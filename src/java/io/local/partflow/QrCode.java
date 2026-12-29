package io.local.partflow;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.EncodeHintType;
import com.google.zxing.LuminanceSource;
import com.google.zxing.NotFoundException;
import com.google.zxing.ReaderException;
import com.google.zxing.WriterException;
import com.google.zxing.common.DecoderResult;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.multi.qrcode.detector.MultiDetector;
import com.google.zxing.qrcode.decoder.Decoder;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.google.zxing.qrcode.encoder.ByteMatrix;
import com.google.zxing.qrcode.encoder.Encoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

final class QrCode {
    // Version 40-M can hold 2,330 bytes including a UTF-8 ECI header.
    static final int MAX_TEXT_BYTES = 2330;
    private static final int QUIET_ZONE = 4;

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

    private static final int CACHE_LIMIT = 128;
    private static final Map<String, String> SVG_CACHE = new LinkedHashMap<>(CACHE_LIMIT, 0.75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, String> eldest) { return size() > CACHE_LIMIT; }
    };

    static String svg(String text) throws WriterException {
        if (!validText(text)) throw new WriterException("Invalid QR text");
        synchronized (SVG_CACHE) {
            String cached = SVG_CACHE.get(text);
            if (cached != null) return cached;
        }
        var hints = StandardCharsets.US_ASCII.newEncoder().canEncode(text) ? Map.<EncodeHintType, String>of()
            : Map.of(EncodeHintType.CHARACTER_SET, "UTF-8");
        ByteMatrix matrix = Encoder.encode(text, ErrorCorrectionLevel.M, hints).getMatrix();
        int size = matrix.getWidth(), outer = size + 2 * QUIET_ZONE;
        StringBuilder svg = new StringBuilder("<svg xmlns='http://www.w3.org/2000/svg' shape-rendering='crispEdges' viewBox='0 0 ");
        svg.append(outer).append(' ').append(outer).append("'><rect width='100%' height='100%' fill='#fff'/><path fill='#000' d='");
        for (int y = 0; y < size; y++) {
            for (int x = 0; x < size;) {
                if (matrix.get(x, y) != 1) { x++; continue; }
                int start = x++;
                while (x < size && matrix.get(x, y) == 1) x++;
                svg.append('M').append(start + QUIET_ZONE).append(' ').append(y + QUIET_ZONE)
                    .append('h').append(x - start).append("v1H").append(start + QUIET_ZONE).append('z');
            }
        }
        String result = svg.append("'/></svg>").toString();
        synchronized (SVG_CACHE) { SVG_CACHE.put(text, result); }
        return result;
    }
}
