package io.local.partflow;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.LuminanceSource;
import com.google.zxing.NotFoundException;
import com.google.zxing.ReaderException;
import com.google.zxing.common.DecoderResult;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.multi.qrcode.detector.MultiDetector;
import com.google.zxing.qrcode.decoder.Decoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/** Photo QR recognition for the legacy/photo path. On-screen QR codes are rendered by the JS engine. */
final class QrCode {
    // Version 40-M can hold 2,330 bytes including a UTF-8 ECI header.
    static final int MAX_TEXT_BYTES = 2330;

    static final class Invalid extends Exception {
        Invalid(String message) { super(message); }
    }

    static String recognize(LuminanceSource source) throws Invalid {
        var hints = Map.of(DecodeHintType.TRY_HARDER, Boolean.TRUE);
        Decoder decoder = new Decoder();
        DecoderResult decoded = null;
        for (LuminanceSource polarity : new LuminanceSource[]{source, source.invert()}) {
            try {
                var bits = new BinaryBitmap(new HybridBinarizer(polarity)).getBlackMatrix();
                for (var candidate : new MultiDetector(bits).detectMulti(hints)) {
                    DecoderResult result;
                    try { result = decoder.decode(candidate.getBits(), hints); }
                    catch (ReaderException e) { continue; }
                    if (decoded != null) throw new Invalid("照片中识别到多个二维码，请裁剪到只留要绑定的那个码。");
                    decoded = result;
                }
            } catch (NotFoundException ignored) {}
            if (decoded != null) break;
        }
        if (decoded == null) return null;
        // FNC1/GS1 and structured append can change what a scanner sends even if getText() looks valid.
        if (decoded.hasStructuredAppend() || decoded.getSymbologyModifier() > 2 || !validText(decoded.getText()))
            throw new Invalid("这个二维码不是可保存的单个文本码，或内容太长。原有二维码未更改。");
        return decoded.getText();
    }

    static boolean validText(String text) {
        return text != null && !text.isEmpty() && text.length() <= MAX_TEXT_BYTES
            && StandardCharsets.UTF_8.newEncoder().canEncode(text)
            && text.getBytes(StandardCharsets.UTF_8).length <= MAX_TEXT_BYTES;
    }
}
