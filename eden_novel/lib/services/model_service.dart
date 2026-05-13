import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:llamadart/llamadart.dart';

/// On-device GGUF inference. No cloud LLM calls.
class ModelService {
  ModelService();

  LlamaEngine? _engine;
  String? _loadedPath;

  bool get isLoaded =>
      _engine != null && _loadedPath != null && _loadedPath!.isNotEmpty;

  String? get loadedPath => _loadedPath;

  Future<void> loadModel(String absolutePath) async {
    await dispose();
    final engine = LlamaEngine(LlamaBackend());
    try {
      await engine.loadModel(absolutePath);
      _engine = engine;
      _loadedPath = absolutePath;
    } catch (e, st) {
      await engine.dispose();
      debugPrint('ModelService.loadModel failed: $e\n$st');
      rethrow;
    }
  }

  Future<String> complete(String prompt, {int maxTokens = 512}) async {
    final engine = _engine;
    if (engine == null) {
      throw StateError('Model not loaded');
    }
    final buffer = StringBuffer();
    final params = GenerationParams(maxTokens: maxTokens);
    await for (final token in engine.generate(prompt, params: params)) {
      buffer.write(token);
    }
    return buffer.toString();
  }

  Stream<String> completeStream(String prompt, {int maxTokens = 2048}) async* {
    final engine = _engine;
    if (engine == null) {
      throw StateError('Model not loaded');
    }
    final params = GenerationParams(maxTokens: maxTokens);
    await for (final token in engine.generate(prompt, params: params)) {
      yield token;
    }
  }

  Future<void> dispose() async {
    final e = _engine;
    _engine = null;
    _loadedPath = null;
    if (e != null) {
      await e.dispose();
    }
  }
}
