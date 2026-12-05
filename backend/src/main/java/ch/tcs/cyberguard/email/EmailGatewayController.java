package ch.tcs.cyberguard.email;

import ch.tcs.cyberguard.analysis.*;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import io.swagger.v3.oas.annotations.Operation;

@RestController
@RequestMapping("/api/email")
public class EmailGatewayController {
    private final AnalysisService analysis;private final JdbcClient db;private final String token;private final TransactionTemplate transaction;
    public EmailGatewayController(AnalysisService analysis,JdbcClient db,@Value("${app.email.token}") String token,PlatformTransactionManager manager){this.analysis=analysis;this.db=db;this.token=token;this.transaction=new TransactionTemplate(manager);}
    public record IncomingEmail(@NotNull UUID eventId,@NotBlank @Size(max=12000) String plainText,@NotNull Language language,@AssertTrue boolean consent) {}
    public record Receipt(UUID analysisId,Risk risk,String source,boolean duplicate) {}
    @Operation(summary="Plain-text email gateway webhook",description="Gateway authenticates with Bearer EMAIL_GATEWAY_TOKEN, strips MIME/HTML/attachments, obtains consent, and assigns a stable UUID eventId. Never submit sender or recipient metadata. Returns assessment metadata to the gateway; this service does not send email.")
    @PostMapping("/inbound")
    public synchronized ResponseEntity<Receipt> inbound(@RequestHeader(value="Authorization",defaultValue="") String authorization,@Valid @RequestBody IncomingEmail email){
        if(token.length()<32 || !MessageDigest.isEqual(("Bearer "+token).getBytes(StandardCharsets.UTF_8),authorization.getBytes(StandardCharsets.UTF_8)))return ResponseEntity.status(401).build();
        return transaction.execute(status -> {
        var existing=db.sql("SELECT a.id,a.risk,a.synthetic FROM email_delivery e JOIN analysis a ON a.id=e.analysis_id WHERE e.event_id=?")
            .param(email.eventId()).query((rs,n)->new Receipt(rs.getObject(1,UUID.class),Risk.valueOf(rs.getString(2)),rs.getBoolean(3)?"DEMO":"APERTUS",true)).optional();
        if(existing.isPresent())return ResponseEntity.ok(existing.get());
        var result=analysis.analyze(email.plainText());
        db.sql("INSERT INTO email_delivery(event_id,analysis_id) VALUES (?,?)").params(email.eventId(),result.id()).update();
        return ResponseEntity.ok(new Receipt(result.id(),result.risk(),result.source(),false));
        });
    }
}
