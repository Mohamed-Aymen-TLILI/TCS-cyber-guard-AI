package ch.tcs.cyberguard.ocr;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import static org.assertj.core.api.Assertions.*;
class OcrServiceTest {
 private MockMultipartFile image()throws Exception{
  var image=new BufferedImage(200,100,BufferedImage.TYPE_INT_ARGB);
  var out=new ByteArrayOutputStream();ImageIO.write(image,"png",out);
  return new MockMultipartFile("image","screenshot.png","image/png",out.toByteArray());
 }
 @Test void transparentScreenshotIsFlattenedBeforeRecognition()throws Exception{
  var service=new OcrService("unused","eng"){@Override protected String recognize(BufferedImage image){
   assertThat(image.getType()).isEqualTo(BufferedImage.TYPE_INT_RGB);assertThat(image.getRGB(0,0)).isEqualTo(java.awt.Color.WHITE.getRGB());return "Readable text";
  }};
  try{assertThat(service.extract(image())).isEqualTo("Readable text");}finally{service.close();}
 }
 @Test void emptyOcrIsAnExplicitNoTextError()throws Exception{
  var service=new OcrService("unused","eng"){@Override protected String recognize(BufferedImage image){return "  \n";}};
  try{assertThatThrownBy(()->service.extract(image())).isInstanceOf(OcrException.class).hasMessage("NO_TEXT_FOUND");}finally{service.close();}
 }
 @Test void invalidBytesAreNotReportedAsNetworkFailure(){
  var service=new OcrService("unused","eng");
  try{assertThatThrownBy(()->service.extract(new MockMultipartFile("image","a.png","image/png",new byte[]{1,2,3}))).isInstanceOf(OcrException.class).hasMessage("INVALID_IMAGE");}finally{service.close();}
 }
 @Test void excessiveOcrTextHasAnActionableError()throws Exception{
  var service=new OcrService("unused","eng"){@Override protected String recognize(BufferedImage image){return "a".repeat(12001);}};
  try{assertThatThrownBy(()->service.extract(image())).isInstanceOf(OcrException.class).hasMessage("OCR_TOO_MUCH_TEXT");}finally{service.close();}
 }
}
