import 'package:flutter/material.dart';

import 'eden_portrait.dart';

class MessengerBubble extends StatelessWidget {
  const MessengerBubble({
    super.key,
    required this.name,
    required this.text,
    required this.color,
    this.avatarPath,
    this.emotion,
  });

  final String name;
  final String text;
  final Color color;
  final String? avatarPath;
  final String? emotion;

  @override
  Widget build(BuildContext context) {
    final bg = edenPortraitImageProvider(avatarPath);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          CircleAvatar(
            radius: 22,
            backgroundImage: bg,
            child: bg == null
                ? Text(
                    name.isNotEmpty ? name.substring(0, 1).toUpperCase() : '?',
                  )
                : null,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  emotion != null ? '$name · $emotion' : name,
                  style: Theme.of(context).textTheme.labelSmall,
                ),
                const SizedBox(height: 2),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.25),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: color.withValues(alpha: 0.5)),
                  ),
                  child: Text(text),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
