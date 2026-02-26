/**
 * Utility to convert PDF files to images on the client side.
 * This utilizes pdfjs-dist which should be available via a script or imported.
 */

export async function convertPdfToImages(file: File): Promise<string[]> {
  // We use the pdfjs-dist library. In a real project we'd use npm,
  // but for the sake of this implementation, we assume the environment is handled.
  // We'll dynamically import pdfjs-dist if needed or use a CDN version.
  
  try {
    const pdfjsLib = await import('pdfjs-dist');
    // Set worker source to a CDN for ease of use in this environment
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const images: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better OCR
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) continue;

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport }).promise;
      images.push(canvas.toDataURL('image/jpeg', 0.85));
    }

    return images;
  } catch (error) {
    console.error('Error converting PDF to images:', error);
    throw new Error('Failed to process PDF pages. Please ensure it is a valid PDF document.');
  }
}

export async function fileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
