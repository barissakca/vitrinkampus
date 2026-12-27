export function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "development" &&
    process.env.DEMO_MODE === "true" &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL
  ) {
    // Overlap local setup with compilation. The first reader awaits the same promise.
    void import("./server/demo-db")
      .then((m) => m.local())
      .catch(() =>
        console.warn("Vitrin demo başlangıcı ilk istekte tekrar denenecek."),
      );
  }
}
