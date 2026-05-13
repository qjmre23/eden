import '../core/utils.dart';

class MetadataParser {
  /// Pulls JSON object from model output if present.
  static Map<String, dynamic> tryParseJsonObject(String text) {
    final start = text.indexOf('{');
    final end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return {};
    final slice = text.substring(start, end + 1);
    return safeJsonDecode(slice);
  }
}
