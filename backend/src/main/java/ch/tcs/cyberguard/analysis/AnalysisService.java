package ch.tcs.cyberguard.analysis;

import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.util.UUID;
import ch.tcs.cyberguard.community.CommunityService;

@Service
public class AnalysisService {
    private final ContentSanitizer sanitizer;
    private final AssessmentEngine assessor;
    private final String mode;
    private final CommunityService community;
    public AnalysisService(ContentSanitizer sanitizer,AssessmentEngine assessor,@Value("${app.ai-mode}") String mode,CommunityService community) {
        this.sanitizer=sanitizer; this.assessor=assessor; this.mode=mode;this.community=community;
    }
    public Result analyze(String text) {
        if(text==null || text.isBlank() || text.length()>12000)throw new IllegalArgumentException();
        var clean=sanitizer.sanitize(text);
        var verdict=assessor.assess(clean.text());
        boolean demo=mode.equals("demo");
        int similar=community.similar(clean.indicators(),demo);
        UUID id=community.save(verdict,clean.indicators(),demo);
        return new Result(id,verdict.risk(),verdict.confidence(),verdict.threats().stream().distinct().toList(),
            verdict.recommendations().stream().distinct().toList(),mode.equals("demo") ? "DEMO" : "APERTUS",
            true,similar,!clean.indicators().isEmpty());
    }
}
