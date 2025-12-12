'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Sparkles, X, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';

interface DocumentUploadProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: () => void;
}

export default function DocumentUpload({ open, onOpenChange, onUploadComplete }: DocumentUploadProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [activeTab, setActiveTab] = useState('upload');
  const [useOcr, setUseOcr] = useState(true);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [processingProgress, setProcessingProgress] = useState<number>(0);

  const preprocessImageForOcr = async (file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
      });

      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.floor(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = 'grayscale(1) contrast(1.2)';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/png', 0.92)
      );
      return blob || file;
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const extractTextFromImage = async (file: File) => {
    setProcessingLabel('Extracting text from image');
    setProcessingProgress(5);

    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, {
      logger: (m: any) => {
        if (m?.status && typeof m.progress === 'number') {
          setProcessingLabel(m.status);
          setProcessingProgress(Math.max(5, Math.min(95, Math.round(m.progress * 100))));
        }
      }
    } as any);

    try {
      const input = await preprocessImageForOcr(file);
      const { data } = await worker.recognize(input as any);
      setProcessingProgress(100);
      return (data?.text || '').trim();
    } finally {
      await worker.terminate();
    }
  };

  const processDocument = async (content: string, fileData?: { url: string; name: string; type: string }) => {
    setIsProcessing(true);

    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          file_url: fileData?.url,
          file_name: fileData?.name,
          file_type: fileData?.type
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to process document');
      }

      toast.success('Document processed', {
        description: `"${data.document.title}" has been organized.`
      });

      setTextContent('');
      setActiveTab('upload');
      onOpenChange(false);
      onUploadComplete();
    } catch (e) {
      toast.error('Processing failed', {
        description: e instanceof Error ? e.message : 'An error occurred'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsProcessing(true);
    setProcessingLabel('Preparing');
    setProcessingProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) {
        throw new Error(uploadData.error || 'Failed to upload file');
      }

      let content = '';
      if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        content = await file.text();
      } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        // Use extracted text from server
        if (uploadData.extractedText && uploadData.extractedText.length > 100) {
          content = uploadData.extractedText;
          toast.success('PDF text extracted', {
            description: `Extracted ${content.length} characters from PDF`
          });
        } else {
          content = `[PDF Document: ${file.name}] - Could not extract text. Please paste the content manually.`;
          setTextContent(content);
          setActiveTab('paste');
          setIsProcessing(false);
          return;
        }
      } else if (file.type.startsWith('image/')) {
        if (!useOcr) {
          setTextContent(`[Image: ${file.name}] Paste the text from this image (WhatsApp/photo) here.`);
          setActiveTab('paste');
          setIsProcessing(false);
          return;
        }
        const ocrText = await extractTextFromImage(file);
        if (ocrText.length < 20) {
          setTextContent(`[Image: ${file.name}] OCR could not extract enough text. Please paste the content manually.`);
          setActiveTab('paste');
          setIsProcessing(false);
          toast.error('OCR could not read this image');
          return;
        }
        content = ocrText;
      } else {
        content = await file.text();
      }

      await processDocument(content, {
        url: uploadData.url,
        name: uploadData.fileName,
        type: uploadData.fileType
      });
    } catch (e) {
      toast.error('Upload failed', {
        description: e instanceof Error ? e.message : 'An error occurred'
      });
      setIsProcessing(false);
      setProcessingLabel(null);
      setProcessingProgress(0);
    }
  }, [useOcr]);

  const { getRootProps, getInputProps, isDragActive, isDragAccept, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp']
    },
    maxFiles: 1,
    disabled: isProcessing
  });

  const handleTextSubmit = async () => {
    if (!textContent.trim()) return;
    await processDocument(textContent.trim());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-0 overflow-hidden gap-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
               <Sparkles className="size-5" />
            </div>
            Add Document
          </DialogTitle>
          <DialogDescription className="text-base">
            Upload a circular, letter, or notice to let AI organize it.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 pt-2">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="upload">Upload File</TabsTrigger>
              <TabsTrigger value="paste">Paste Text</TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="mt-0">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 text-sm">
                  <ImageIcon className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground">WhatsApp photos supported</span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="ocr" checked={useOcr} onCheckedChange={setUseOcr} disabled={isProcessing} />
                  <Label htmlFor="ocr" className="text-sm">OCR</Label>
                </div>
              </div>

              <div
                {...getRootProps()}
                className={cn(
                  "relative group cursor-pointer flex flex-col items-center justify-center w-full h-64 rounded-xl border-2 border-dashed transition-all duration-300 bg-muted/5",
                  isDragActive && "border-primary bg-primary/5 scale-[0.99]",
                  isDragAccept && "border-green-500 bg-green-500/5",
                  isDragReject && "border-red-500 bg-red-500/5",
                  !isDragActive && "hover:border-primary/50 hover:bg-muted/20",
                  isProcessing && "pointer-events-none opacity-50"
                )}
              >
                <input {...getInputProps()} />
                
                {isProcessing ? (
                  <div className="w-full max-w-sm px-6 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{processingLabel || 'Working'}</span>
                      <span className="text-muted-foreground">{processingProgress}%</span>
                    </div>
                    <Progress value={processingProgress} className="h-2" />
                    <p className="text-xs text-muted-foreground text-center">
                      {processingLabel?.toLowerCase().includes('recognizing') ? 'Reading text…' : 'Processing…'}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 text-center p-6">
                    <div className={cn(
                      "size-16 rounded-full bg-muted flex items-center justify-center transition-all group-hover:scale-110 group-hover:bg-primary/10",
                      isDragActive && "bg-primary/20 scale-110"
                    )}>
                      <Upload className={cn(
                        "size-8 text-muted-foreground transition-colors group-hover:text-primary",
                        isDragActive && "text-primary"
                      )} />
                    </div>
                    <div>
                      <p className="font-semibold text-lg mb-1">
                        {isDragActive ? 'Drop to upload' : 'Click or drag file here'}
                      </p>
                      <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                        Support for PDF, Word, Text, and images. Max 10MB.
                      </p>
                    </div>
                    <div className="flex gap-2 text-xs text-muted-foreground mt-2">
                       <span className="bg-background px-2 py-1 rounded border">.pdf</span>
                       <span className="bg-background px-2 py-1 rounded border">.docx</span>
                       <span className="bg-background px-2 py-1 rounded border">.txt</span>
                       <span className="bg-background px-2 py-1 rounded border">.jpg</span>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="paste" className="mt-0">
               <div className="relative">
                  <Textarea
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    placeholder="Paste the content of the circular or letter here..."
                    className="min-h-[256px] resize-none p-4 text-base font-mono leading-relaxed bg-muted/5 focus:bg-background transition-colors"
                    disabled={isProcessing}
                  />
                  {textContent && (
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="absolute top-2 right-2 h-6 w-6 opacity-50 hover:opacity-100"
                      onClick={() => setTextContent('')}
                    >
                      <X className="size-3" />
                    </Button>
                  )}
               </div>
               <div className="mt-4 flex justify-end">
                  <Button
                    onClick={handleTextSubmit}
                    disabled={isProcessing || !textContent.trim()}
                    className="w-full sm:w-auto min-w-[140px]"
                  >
                    {isProcessing ? (
                      'Processing...'
                    ) : (
                      <>
                        <Sparkles className="size-4 mr-2" />
                        Analyze Text
                      </>
                    )}
                  </Button>
               </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
