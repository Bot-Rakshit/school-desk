import { extractText } from 'unpdf';

export async function extractTextFromPDF(pdfBuffer: Buffer | Uint8Array): Promise<string> {
  try {
    const data = pdfBuffer instanceof Uint8Array ? pdfBuffer : new Uint8Array(pdfBuffer);
    const { text } = await extractText(data);
    const result = Array.isArray(text) ? text.join('\n') : (text || '');
    return result;
  } catch (error) {
    console.error('PDF parsing error:', error);
    return '';
  }
}

export async function extractTextFromPDFUrl(url: string): Promise<string> {
  try {
    console.log('Fetching PDF from URL:', url);
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/pdf'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch PDF: ${response.status} ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    console.log(`Downloaded PDF: ${arrayBuffer.byteLength} bytes`);
    
    const uint8Array = new Uint8Array(arrayBuffer);
    const { text } = await extractText(uint8Array);
    const result = Array.isArray(text) ? text.join('\n') : (text || '');
    
    console.log(`Extracted text length: ${result.length} characters`);
    return result;
  } catch (error) {
    console.error('PDF fetch/parse error:', error);
    return '';
  }
}
