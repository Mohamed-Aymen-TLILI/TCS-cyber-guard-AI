package ch.tcs.cyberguard.analysis;

import org.springframework.stereotype.Service;
import java.util.concurrent.Semaphore;
import ch.tcs.cyberguard.analysis.AnalysisDtos.Verdict;

/** Shared AI capacity, with no persistence or community side effects. */
@Service
public class AssessmentEngine {
    private final RiskAssessor assessor;
    private final ContentSanitizer sanitizer;
    private final Semaphore slots=new Semaphore(4);
    public AssessmentEngine(RiskAssessor assessor,ContentSanitizer sanitizer){this.assessor=assessor;this.sanitizer=sanitizer;}
    public Verdict assess(String text){
        if(text==null || text.isBlank() || text.length()>12000)throw new IllegalArgumentException();
        if(!slots.tryAcquire())throw new AnalysisUnavailableException();
        try{return assessor.assess(sanitizer.sanitize(text).text());}finally{slots.release();}
    }
}
