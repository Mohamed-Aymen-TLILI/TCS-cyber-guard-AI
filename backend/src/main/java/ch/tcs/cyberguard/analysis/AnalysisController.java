package ch.tcs.cyberguard.analysis;

import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AnalysisController {
    private final AnalysisService service;
    private final ContentSanitizer sanitizer;
    @Value("${app.ai-mode}") private String mode;
    @Value("${app.email.address}") private String emailAddress;
    @Value("${app.email.token}") private String emailToken;
    public AnalysisController(AnalysisService service,ContentSanitizer sanitizer) { this.service=service; this.sanitizer=sanitizer; }
    @PostMapping("/analyze/text") public Result text(@Valid @RequestBody TextRequest request) { return service.analyze(request.text()); }
    @PostMapping("/analyze/url") public Result url(@Valid @RequestBody UrlRequest request) {
        sanitizer.domain(request.url()); return service.analyze(request.url());
    }
    @PostMapping("/analyze/phone") public Result phone(@Valid @RequestBody PhoneRequest request) { return service.analyze(request.phone()); }
    @GetMapping("/config") public Map<String,Object> config() {
        return Map.of("mode",mode,"emailForwardAddress",emailToken.length()<32 ? "" : emailAddress);
    }
    @GetMapping("/health") public Map<String,String> health() { return Map.of("status","UP"); }
}
