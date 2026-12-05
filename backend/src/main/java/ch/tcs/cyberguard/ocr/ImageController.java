package ch.tcs.cyberguard.ocr;
import ch.tcs.cyberguard.analysis.*;
import ch.tcs.cyberguard.analysis.AnalysisDtos.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import io.swagger.v3.oas.annotations.Operation;

@RestController
@RequestMapping("/api/analyze")
public class ImageController {
    private final OcrService ocr;private final AnalysisService analysis;
    public ImageController(OcrService ocr,AnalysisService analysis){this.ocr=ocr;this.analysis=analysis;}
    @Operation(summary="Analyze a JPEG/PNG screenshot or camera image",description="8 MB, 16 megapixels maximum. The image is never stored. OCR text is sanitized before AI processing.")
    @PostMapping(value="/image",consumes="multipart/form-data")
    public Result image(@RequestPart MultipartFile image,@RequestParam Language language,@RequestParam boolean consent){
        if(!consent)throw new IllegalArgumentException();return analysis.analyze(ocr.extract(image));
    }
}
