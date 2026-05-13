import 'tag_parser.dart';

export 'tag_parser.dart';

/// High-level narrative parsing entry (delegates to [TagParser]).
class NarrativeParser {
  static ParsedScene parseScene(String raw) => TagParser.parse(raw);
}
