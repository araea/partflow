package io.local.partflow;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import com.google.zxing.qrcode.QRCodeWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Map;

class QrCodeTest {
    private static final int WHITE = 0xffffffff, BLACK = 0xff000000;
    private static final String SAMPLE = "10000000000#T260101000001#V000001#";

    public static void main(String[] args) throws Exception {
        // Recognize a QR occupying only part of a larger source raster, independently generated.
        int[] photo = blank(1200, 800);
        place(photo, 1200, 780, 450, SAMPLE);
        equal(SAMPLE, QrCode.recognize(new RGBLuminanceSource(1200, 800, photo)));
        int[] inverted = Arrays.stream(photo).map(p -> p ^ 0x00ffffff).toArray();
        equal(SAMPLE, QrCode.recognize(new RGBLuminanceSource(1200, 800, inverted)));
        place(photo, 1200, 160, 360, "OTHER");
        try {
            QrCode.recognize(new RGBLuminanceSource(1200, 800, photo));
            throw new AssertionError("Accepted a photo with multiple codes");
        } catch (QrCode.Invalid expected) {
            if (!expected.getMessage().contains("多个")) throw expected;
        }
        equal(null, QrCode.recognize(new RGBLuminanceSource(160, 160, blank(160, 160))));

        // UTF-8 payload round trip through the system encoder and our recognizer.
        for (String text : new String[]{SAMPLE, " 雾灯#é/😀?\r\n  ", "#&+=%?<>\u0000'", "é".repeat(1165)}) {
            int side = text.length() > 80 ? 760 : 165;
            int[] raster = blank(900, 900);
            place(raster, 900, 60, 60, text, side);
            equal(text, QrCode.recognize(new RGBLuminanceSource(900, 900, raster)));
        }

        // Cross-implementation proof: matrices produced by the JS engine (src/assets/qr.js)
        // must decode back to the exact text with ZXing.
        if (args.length > 0) {
            List<String> lines = Files.readAllLines(Path.of(args[0]));
            int checked = 0, i = 0;
            while (i < lines.size()) {
                String[] head = lines.get(i++).split("\\|", 5);
                String label = head[1], text = new String(Base64.getDecoder().decode(head[4]), StandardCharsets.UTF_8);
                int size = Integer.parseInt(head[3]);
                String[] rows = new String[size];
                for (int r = 0; r < size; r++) rows[r] = lines.get(i++);
                int quiet = 4, scale = 3, dim = (size + 2 * quiet) * scale;
                int[] pixels = blank(dim, dim);
                for (int r = 0; r < size; r++) for (int c = 0; c < size; c++) if (rows[r].charAt(c) == '#') {
                    int x0 = (c + quiet) * scale, y0 = (r + quiet) * scale;
                    for (int y = 0; y < scale; y++) Arrays.fill(pixels, (y0 + y) * dim + x0, (y0 + y) * dim + x0 + scale, BLACK);
                }
                String decoded = new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(dim, dim, pixels)))).getText();
                if (!decoded.equals(text)) throw new AssertionError("fixture mismatch " + label);
                if (text.length() <= 300) equal(text, QrCode.recognize(new RGBLuminanceSource(dim, dim, pixels)));
                checked++;
            }
            if (checked < 4) throw new AssertionError("too few JS fixtures");
            System.out.println("JS QR fixtures decoded: " + checked);
        }
        if (QrCode.validText("") || QrCode.validText("\uD800") || QrCode.validText("é".repeat(1166)))
            throw new AssertionError("Accepted invalid payload");
        System.out.println("QR recognition and JS/Zxing cross check passed");
    }

    private static int[] blank(int w, int h) {
        int[] pixels = new int[w * h];
        Arrays.fill(pixels, WHITE);
        return pixels;
    }

    private static void place(int[] pixels, int stride, int left, int top, String text) throws Exception {
        place(pixels, stride, left, top, text, 165);
    }
    private static void place(int[] pixels, int stride, int left, int top, String text, int side) throws Exception {
        var code = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, side, side, Map.of(EncodeHintType.CHARACTER_SET, "UTF-8"));
        for (int y = 0; y < code.getHeight(); y++) for (int x = 0; x < code.getWidth(); x++) {
            if (code.get(x, y)) pixels[(top + y) * stride + left + x] = BLACK;
        }
    }

    private static void equal(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("QR text mismatch: " + actual);
    }
}
