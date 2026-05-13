import 'tag_parser.dart';

class ChoiceParser {
  static List<String> extractChoices(String raw) =>
      TagParser.parse(raw).choices;
}
