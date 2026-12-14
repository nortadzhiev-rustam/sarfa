package expo.modules.receiptreader

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reads the text of a photo on the phone with ML Kit's bundled Latin model, so it works offline and
 * nothing leaves the device. ML Kit has no Cyrillic model: digits and Latin text come through,
 * Cyrillic words may not. Each line comes back with its box in pixels of the upright image.
 */
class ReceiptReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ReceiptReader")

    // `languages` is for Vision on iOS; the Latin model takes no hints.
    AsyncFunction("recognizeText") { uri: String, _: List<String>, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("ERR_NO_CONTEXT", "The app context is not available", null)
        return@AsyncFunction
      }
      val image = try {
        InputImage.fromFilePath(context, Uri.parse(uri))
      } catch (e: Exception) {
        promise.reject("ERR_IMAGE", "Could not read the image at '$uri'", e)
        return@AsyncFunction
      }
      val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      recognizer.process(image)
        .addOnSuccessListener { result ->
          val lines = result.textBlocks.flatMap { it.lines }.mapNotNull { line ->
            val box = line.boundingBox ?: return@mapNotNull null
            mapOf(
              "text" to line.text,
              "x" to box.left.toDouble(),
              "y" to box.top.toDouble(),
              "width" to box.width().toDouble(),
              "height" to box.height().toDouble(),
            )
          }
          promise.resolve(lines)
        }
        .addOnFailureListener { e ->
          promise.reject("ERR_RECOGNIZE", e.message ?: "Text recognition failed", e)
        }
        .addOnCompleteListener { recognizer.close() }
    }
  }
}
