/// Optional cloud mirror (MongoDB, etc.). Disabled unless wired by host app.
class SyncService {
  Future<void> mirrorIfOnline() async {
    // Intentionally empty: no external sync in scaffold.
  }
}
