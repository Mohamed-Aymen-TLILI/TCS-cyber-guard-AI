package ch.tcs.cyberguard.config;
import ch.tcs.cyberguard.analysis.AnalysisUnavailableException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
public class ApiExceptionHandler {
    public record Error(String code,String message) {}
    @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
    ResponseEntity<Error> response(org.springframework.web.server.ResponseStatusException e){return ResponseEntity.status(e.getStatusCode()).body(new Error(e.getStatusCode().value()==401?"TEAM_ACCESS_REQUIRED":e.getStatusCode().value()==404?"TEST_NOT_FOUND":"TEST_LIBRARY_FULL","Team library request could not complete."));}
    @ExceptionHandler(ch.tcs.cyberguard.email.EmailTextExtractor.InvalidEmail.class)
    ResponseEntity<Error> email(){return ResponseEntity.unprocessableEntity().body(new Error("INVALID_EMAIL","Use an EML below 8 MB with a readable body up to 12000 characters, or paste the body text."));}
    @ExceptionHandler(ch.tcs.cyberguard.ocr.OcrException.class)
    ResponseEntity<Error> ocr(ch.tcs.cyberguard.ocr.OcrException e){return ResponseEntity.status(e.code.status).body(new Error(e.code.name(),"Image processing could not complete."));}
    @ExceptionHandler({MethodArgumentNotValidException.class,HttpMessageNotReadableException.class,IllegalArgumentException.class})
    ResponseEntity<Error> invalid(Exception e) { return ResponseEntity.badRequest().body(new Error("INVALID_INPUT","Check the input, language and consent.")); }
    @ExceptionHandler(AnalysisUnavailableException.class)
    ResponseEntity<Error> unavailable() { return ResponseEntity.status(503).body(new Error("ANALYSIS_UNAVAILABLE","Analysis unavailable. Retry later; do not assume this content is safe.")); }
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<Error> large() { return ResponseEntity.status(413).body(new Error("IMAGE_TOO_LARGE","Maximum image size is 8 MB.")); }
    @ExceptionHandler(ch.tcs.cyberguard.community.CommunityService.ExpiredAnalysisException.class)
    ResponseEntity<Error> expired() { return ResponseEntity.status(404).body(new Error("ANALYSIS_EXPIRED","Analyze again before reporting.")); }
    @ExceptionHandler({org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,org.springframework.web.bind.MissingServletRequestParameterException.class,org.springframework.web.multipart.support.MissingServletRequestPartException.class})
    ResponseEntity<Error> parameters(Exception e){return invalid(e);}
    @ExceptionHandler(Exception.class)
    ResponseEntity<Error> other(Exception e) { return ResponseEntity.status(500).body(new Error("INTERNAL_ERROR","The request could not be completed.")); }
}
