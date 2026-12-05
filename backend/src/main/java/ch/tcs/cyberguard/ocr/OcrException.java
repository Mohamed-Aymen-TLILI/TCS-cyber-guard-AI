package ch.tcs.cyberguard.ocr;
public class OcrException extends RuntimeException {
    public enum Code {
        INVALID_IMAGE(400), IMAGE_TOO_LARGE(413), NO_TEXT_FOUND(422), OCR_TOO_MUCH_TEXT(422),
        OCR_BUSY(429), OCR_TIMEOUT(503), OCR_UNAVAILABLE(503);
        public final int status;
        Code(int status){this.status=status;}
    }
    public final Code code;
    public OcrException(Code code){super(code.name());this.code=code;}
}
