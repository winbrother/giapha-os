export async function uploadGalleryImage(file: File): Promise<{ url: string | null; error: Error | null }> {
  try {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({ url: reader.result as string, error: null });
      };
      reader.onerror = (err) => {
        resolve({ url: null, error: new Error("Failed to read image file: " + err) });
      };
      reader.readAsDataURL(file);
    });
  } catch (error) {
    console.error("Error processing image file:", error);
    return { url: null, error: error as Error };
  }
}
