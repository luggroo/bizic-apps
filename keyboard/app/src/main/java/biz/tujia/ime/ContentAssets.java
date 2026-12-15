package biz.tujia.ime;

import java.io.IOException;
import java.io.InputStream;

/** One immutable generation for the lifetime of the consuming process. */
interface ContentAssets {
    InputStream open(String name) throws IOException;
}
