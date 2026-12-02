package io.local.partflow;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.BarcodeFormat;
import java.util.Arrays;
import java.util.regex.Pattern;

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

        for (String text : new String[]{SAMPLE, " 雾灯#é/😀?\r\n  ", "#&+=%?<>\u0000'", "é".repeat(1165), args.length == 0 ? SAMPLE : args[0]}) {
            // Rasterize the served SVG path at integer scale and scan the result with a separate reader.
            var rendered = rasterize(QrCode.svg(text));
            equal(text, new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(rendered))).getText());
        }
        if (QrCode.validText("") || QrCode.validText("\uD800") || QrCode.validText("é".repeat(1166)))
            throw new AssertionError("Accepted invalid payload");
        System.out.println("QR recognition and SVG round trip passed");
    }

    private static int[] blank(int w, int h) {
        int[] pixels = new int[w * h];
        Arrays.fill(pixels, WHITE);
        return pixels;
    }

    private static void place(int[] pixels, int stride, int left, int top, String text) throws Exception {
        var code = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 165, 165);
        for (int y = 0; y < code.getHeight(); y++) for (int x = 0; x < code.getWidth(); x++) {
            if (code.get(x, y)) pixels[(top + y) * stride + left + x] = BLACK;
        }
    }

    private static RGBLuminanceSource rasterize(String svg) {
        var viewBox = Pattern.compile("viewBox='0 0 (\\d+) \\1'").matcher(svg);
        if (!viewBox.find()) throw new AssertionError("Missing square viewBox");
        int outer = Integer.parseInt(viewBox.group(1)), scale = 5, size = outer * scale;
        int[] pixels = blank(size, size);
        var runs = Pattern.compile("M(\\d+) (\\d+)h(\\d+)v1H(\\d+)z").matcher(svg);
        while (runs.find()) {
            int x = Integer.parseInt(runs.group(1)), y = Integer.parseInt(runs.group(2)), width = Integer.parseInt(runs.group(3));
            if (x != Integer.parseInt(runs.group(4)) || x < 4 || y < 4 || x + width > outer - 4 || y >= outer - 4)
                throw new AssertionError("Invalid run or missing quiet zone");
            for (int row = y * scale; row < (y + 1) * scale; row++)
                Arrays.fill(pixels, row * size + x * scale, row * size + (x + width) * scale, BLACK);
        }
        return new RGBLuminanceSource(size, size, pixels);
    }

    private static void equal(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("QR text mismatch: " + actual);
    }
}
