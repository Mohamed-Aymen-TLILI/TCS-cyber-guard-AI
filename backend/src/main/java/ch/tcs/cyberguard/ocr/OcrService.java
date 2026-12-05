package ch.tcs.cyberguard.ocr;

import net.sourceforge.tess4j.Tesseract;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.multipart.MultipartFile;
import ch.tcs.cyberguard.analysis.AnalysisUnavailableException;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.util.*;
import java.util.concurrent.*;
import jakarta.annotation.PreDestroy;
import static ch.tcs.cyberguard.ocr.OcrException.Code.*;

@Service
public class OcrService {
    private final String datapath,languages;
    // A zero-length queue bounds memory and isolates slow native OCR calls from HTTP threads.
    private final ThreadPoolExecutor worker=new ThreadPoolExecutor(1,1,0,TimeUnit.SECONDS,new SynchronousQueue<>(),r->{Thread t=new Thread(r,"ocr-worker");t.setDaemon(true);return t;});
    public OcrService(@Value("${app.ocr.datapath}") String datapath,@Value("${app.ocr.languages}") String languages){this.datapath=datapath;this.languages=languages;}
    public String extract(MultipartFile file) {
        if(file.getSize()>8L*1024*1024)throw new OcrException(IMAGE_TOO_LARGE);
        if(file.isEmpty() || !Set.of("image/jpeg","image/png").contains(Objects.toString(file.getContentType(),"")))throw new OcrException(INVALID_IMAGE);
        BufferedImage image;
        try(var stream=new MemoryCacheImageInputStream(new ByteArrayInputStream(file.getBytes()))) {
            Iterator<ImageReader> readers=ImageIO.getImageReaders(stream);
            if(!readers.hasNext())throw new IllegalArgumentException();
            ImageReader reader=readers.next();
            try {
                reader.setInput(stream,true,true);
                if(!Set.of("jpeg","png").contains(reader.getFormatName().toLowerCase(Locale.ROOT)))throw new IllegalArgumentException();
                long pixels=(long)reader.getWidth(0)*reader.getHeight(0);
                if(pixels>16_000_000 || reader.getWidth(0)>8000 || reader.getHeight(0)>8000)throw new OcrException(IMAGE_TOO_LARGE);
                if(pixels<100)throw new OcrException(INVALID_IMAGE);
                BufferedImage decoded=reader.read(0);
                image=new BufferedImage(decoded.getWidth(),decoded.getHeight(),BufferedImage.TYPE_INT_RGB);
                var graphics=image.createGraphics();
                try{graphics.setColor(java.awt.Color.WHITE);graphics.fillRect(0,0,image.getWidth(),image.getHeight());graphics.drawImage(decoded,0,0,null);}
                finally{graphics.dispose();decoded.flush();}
            } finally {reader.dispose();}
        }catch(OcrException e){throw e;}catch(Exception e){throw new OcrException(INVALID_IMAGE);}
        try {
            Future<String> result=worker.submit(()->{
                try {return recognize(image);} finally { image.flush(); }
            });
            String text=result.get(30,TimeUnit.SECONDS);
            if(text==null || text.isBlank())throw new OcrException(NO_TEXT_FOUND);
            if(text.length()>12000)throw new OcrException(OCR_TOO_MUCH_TEXT);
            return text;
        }catch(OcrException e){throw e;}
        catch(RejectedExecutionException e){image.flush();throw new OcrException(OCR_BUSY);}
        catch(TimeoutException e){throw new OcrException(OCR_TIMEOUT);}
        catch(InterruptedException e){Thread.currentThread().interrupt();throw new OcrException(OCR_UNAVAILABLE);}
        catch(Exception | LinkageError e){
            // Log types only, never OCR content, file names or native exception messages.
            org.slf4j.LoggerFactory.getLogger(OcrService.class).warn("OCR unavailable: {} / {}",e.getClass().getSimpleName(),e.getCause()==null?"none":e.getCause().getClass().getSimpleName());
            throw new OcrException(OCR_UNAVAILABLE);}
    }
    protected String recognize(BufferedImage image)throws Exception{
        var tesseract=new Tesseract();tesseract.setDatapath(datapath);tesseract.setLanguage(languages);
        tesseract.setVariable("user_defined_dpi","300");return tesseract.doOCR(image);
    }
    @PreDestroy void close(){worker.shutdownNow();}
}
