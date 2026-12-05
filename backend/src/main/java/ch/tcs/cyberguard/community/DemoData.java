package ch.tcs.cyberguard.community;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import ch.tcs.cyberguard.community.CommunityDtos.*;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import java.time.*;
import java.util.*;

@Component
@ConditionalOnProperty(name="app.ai-mode",havingValue="demo")
public class DemoData implements ApplicationRunner {
    private final CommunityService service;private final JdbcClient db;
    public DemoData(CommunityService service,JdbcClient db){this.service=service;this.db=db;}
    @Override @Transactional public void run(ApplicationArguments args){
        if(db.sql("SELECT COUNT(*) FROM analysis WHERE synthetic=true").query(Integer.class).single()>0)return;
        Canton[] cantons={Canton.VD,Canton.GE,Canton.FR,Canton.VS,Canton.ZH,Canton.BE};
        for(int i=0;i<36;i++){
            var risk=i<24?Risk.HIGH:Risk.MEDIUM;
            var id=service.save(new Verdict(risk,0.75,List.of(Threat.PAYMENT_REQUEST),List.of(Advice.DO_NOT_PAY)),List.of("domain:"+(i<24?"parcel-demo.example":"refund-demo.example")),true);
            var receipt=service.report(new ReportRequest(id,cantons[i%cantons.length],true));
            var time=OffsetDateTime.now(ZoneOffset.UTC).minusDays(i%7).minusMinutes(i*3L);
            db.sql("UPDATE analysis SET created_at=? WHERE id=?").params(time,id).update();
            db.sql("UPDATE community_report SET created_at=? WHERE id=?").params(time,receipt.id()).update();
        }
    }
}
