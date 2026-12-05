package ch.tcs.cyberguard.evaluation;

import ch.tcs.cyberguard.analysis.*;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.Operation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

@RestController
@RequestMapping("/api/tests")
public class EvaluationController {
    public enum Origin { SYNTHETIC,TCS_REDACTED,OTHER_REDACTED }
    public enum Expected { SCAM,LEGITIMATE,UNCERTAIN }
    public record NewExample(@NotBlank @Size(max=12000) String text,@NotNull Language language,
        @NotNull Origin origin,@NotNull Expected expected,@AssertTrue boolean consent) {}
    public record ExampleAction(@NotNull UUID id,@AssertTrue boolean consent) {}
    private final EvaluationService service;
    private final String token;
    public EvaluationController(EvaluationService service,@Value("${app.tests.token:}") String token){this.service=service;this.token=token;}
    private void authorize(String supplied){
        if(token.length()<32 || supplied==null || supplied.length()>256 || !MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8),supplied.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }
    @Operation(summary="Private team corpus and latest-result statistics; requires X-Team-Token")
    @GetMapping public EvaluationService.Library list(@RequestHeader(value="X-Team-Token",required=false) String key){authorize(key);return service.list();}
    @Operation(summary="Save a reviewed, redacted example for 30 days; never publish a report")
    @PostMapping("/examples") public EvaluationService.Example add(@RequestHeader(value="X-Team-Token",required=false) String key,@Valid @RequestBody NewExample input){authorize(key);return service.add(input);}
    @Operation(summary="Evaluate one saved example with explicit AI consent, outside community data")
    @PostMapping("/evaluate") public EvaluationService.Run evaluate(@RequestHeader(value="X-Team-Token",required=false) String key,@Valid @RequestBody ExampleAction input){authorize(key);return service.evaluate(input.id());}
    @PostMapping("/delete") public Map<String,Boolean> delete(@RequestHeader(value="X-Team-Token",required=false) String key,@Valid @RequestBody ExampleAction input){authorize(key);service.delete(input.id());return Map.of("deleted",true);}
}
