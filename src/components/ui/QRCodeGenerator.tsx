import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from './Button';
import { Download, Link as LinkIcon, Printer } from 'lucide-react';
import toast from 'react-hot-toast';

interface QRCodeGeneratorProps {
  assetCode: string;
  assetName: string;
  location: string;
}

export function QRCodeGenerator({ assetCode, assetName, location }: QRCodeGeneratorProps) {
  const qrRef = useRef<SVGSVGElement>(null);
  
  // The public URL to access the asset
  const publicUrl = `${window.location.origin}/public/asset/${assetCode}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success('Public link copied to clipboard!');
    } catch (err) {
      toast.error('Failed to copy link');
    }
  };

  const downloadQR = () => {
    if (!qrRef.current) return;
    
    // We need to convert the SVG to a format we can download
    const svgData = new XMLSerializer().serializeToString(qrRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width + 40; // Add padding
      canvas.height = img.height + 40;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Draw white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Draw SVG on top
      ctx.drawImage(img, 20, 20);
      
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `MaintainIQ-QR-${assetCode}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const printLabel = () => {
    if (!qrRef.current) return;
    
    const svgData = new XMLSerializer().serializeToString(qrRef.current);
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Pop-up blocker prevented printing. Please allow pop-ups.');
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR Label - ${assetCode}</title>
          <style>
            body { 
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              display: flex;
              justify-content: center;
              padding: 2rem;
              margin: 0;
            }
            .label {
              border: 2px solid #000;
              border-radius: 8px;
              padding: 1.5rem;
              text-align: center;
              width: 300px;
              page-break-inside: avoid;
            }
            h1 { margin: 0 0 4px 0; font-size: 18px; font-weight: bold; }
            h2 { margin: 0 0 16px 0; font-size: 14px; color: #555; }
            .asset-name { font-size: 20px; font-weight: bold; margin: 16px 0 4px 0; }
            .asset-code { font-size: 16px; margin: 0 0 8px 0; font-family: monospace; }
            .location { font-size: 14px; color: #333; margin: 0; }
            .footer { margin-top: 16px; font-size: 12px; font-weight: bold; }
            .qr-container { display: flex; justify-content: center; margin: 16px 0; }
            svg { max-width: 200px; height: auto; }
          </style>
        </head>
        <body>
          <div class="label">
            <h1>MaintainIQ</h1>
            <h2>Asset Tracking Label</h2>
            <div class="qr-container">
              ${svgData}
            </div>
            <p class="asset-name">${assetName}</p>
            <p class="asset-code">${assetCode}</p>
            <p class="location">Loc: ${location}</p>
            <p class="footer">Scan with phone to view details</p>
          </div>
          <script>
            window.onload = () => {
              window.print();
              setTimeout(() => window.close(), 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="bg-card border border-border p-6 rounded-xl shadow-sm flex flex-col items-center">
      <h3 className="text-lg font-semibold border-b border-border w-full text-center pb-4 mb-6">
        Asset QR Code
      </h3>
      
      <div className="bg-white p-4 rounded-xl border border-gray-200 mb-6 shadow-sm">
        <QRCodeSVG 
          id="asset-qr-code"
          value={publicUrl}
          size={180}
          level="M"
          includeMargin={false}
          ref={qrRef}
        />
      </div>

      <div className="w-full space-y-3">
        <Button variant="default" className="w-full" onClick={printLabel}>
          <Printer className="w-4 h-4 mr-2" /> Print QR Label
        </Button>
        <div className="flex gap-3">
          <Button variant="outline" className="w-1/2" onClick={downloadQR}>
            <Download className="w-4 h-4 mr-2" /> Download
          </Button>
          <Button variant="outline" className="w-1/2" onClick={copyLink}>
            <LinkIcon className="w-4 h-4 mr-2" /> Copy Link
          </Button>
        </div>
      </div>
    </div>
  );
}
