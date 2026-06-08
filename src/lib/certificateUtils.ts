import jsPDF from 'jspdf';

// Helper to convert an image URL to a Base64 string for jsPDF
async function getBase64ImageFromUrl(imageUrl: string): Promise<string> {
  try {
    const res = await fetch(imageUrl);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        resolve(reader.result as string);
      }, false);
      reader.onerror = () => {
        reject(new Error("Failed to read image blob"));
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Error loading logo for PDF certificate:", error);
    return '';
  }
}

export async function generateCertificatePDF(customerName: string, dateInput?: any) {
  // Create a landscape A4 PDF: A4 landscape is 297mm wide x 210mm high
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const width = 297;
  const height = 210;

  // 1. Draw elegant background overlay
  // Pale cream/off-white background color
  doc.setFillColor(244, 240, 235);
  doc.rect(0, 0, width, height, 'F');

  // 2. Draw thick outer charcoal border
  doc.setDrawColor(34, 34, 34);
  doc.setLineWidth(2);
  doc.rect(8, 8, width - 16, height - 16, 'D');

  // 3. Draw inner orange/gold border
  doc.setDrawColor(255, 90, 31); // #FF5A1F
  doc.setLineWidth(0.8);
  doc.rect(11, 11, width - 22, height - 22, 'D');

  // 4. Draw decorative corner accents
  // Top left
  doc.setFillColor(255, 90, 31);
  doc.rect(8, 8, 12, 3, 'F');
  doc.rect(8, 8, 3, 12, 'F');
  // Top right
  doc.rect(width - 20, 8, 12, 3, 'F');
  doc.rect(width - 11, 8, 3, 12, 'F');
  // Bottom left
  doc.rect(8, height - 11, 12, 3, 'F');
  doc.rect(8, height - 20, 3, 12, 'F');
  // Bottom right
  doc.rect(width - 20, height - 11, 12, 3, 'F');
  doc.rect(width - 11, height - 20, 3, 12, 'F');

  // 5. Draw decorative concentric circle target illustration watermark (background graphic)
  // Drawn softly in the center
  doc.setDrawColor(255, 90, 31);
  doc.setLineWidth(0.1);
  const centerX = width / 2;
  const centerY = height / 2 + 10;
  
  // Soft target rings in the background
  doc.circle(centerX, centerY, 30, 'S');
  doc.circle(centerX, centerY, 20, 'S');
  doc.circle(centerX, centerY, 10, 'S');
  
  // Target crosshairs
  doc.line(centerX - 35, centerY, centerX + 35, centerY);
  doc.line(centerX, centerY - 35, centerX, centerY + 35);

  // 6. Load and draw the official ONX Target Sports logo
  const logoBase64 = await getBase64ImageFromUrl('/logo.png');
  let logoYStart = 38;
  if (logoBase64) {
    // Center the logo in the top section
    const logoWidth = 55;
    const logoHeight = 22;
    const logoX = (width - logoWidth) / 2;
    doc.addImage(logoBase64, 'PNG', logoX, 18, logoWidth, logoHeight);
    logoYStart = 48;
  }

  // 7. Add certificate header text
  doc.setTextColor(34, 34, 34);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('CERTIFICATE OF PARTICIPATION', width / 2, logoYStart, { align: 'center' });

  // Thin separator line
  doc.setDrawColor(226, 221, 213);
  doc.setLineWidth(0.5);
  doc.line(width / 2 - 40, logoYStart + 4, width / 2 + 40, logoYStart + 4);

  // 8. Certificate main text
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(100, 100, 100);
  doc.text('This is proudly presented with commendation to', width / 2, logoYStart + 14, { align: 'center' });

  // 9. Recipient Name (Large, styled in bold italic, with maximum emphasis)
  doc.setFont('Helvetica', 'bolditalic');
  doc.setFontSize(28);
  doc.setTextColor(255, 90, 31); // ONX Orange Brand Color
  doc.text(customerName.toUpperCase(), width / 2, logoYStart + 26, { align: 'center' });

  // Draw underlined accent line for the name
  doc.setDrawColor(255, 90, 31);
  doc.setLineWidth(1.2);
  doc.line(width / 2 - 60, logoYStart + 30, width / 2 + 60, logoYStart + 30);

  // 10. Achievement message
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(80, 80, 80);
  
  const textLine1 = 'for successfully completing their';
  const textLine2 = 'one-day hobby session';
  const textLine3 = 'at ONX Target Sports and demonstrating outstanding performance and sportsmanship.';

  doc.text(textLine1, width / 2, logoYStart + 40, { align: 'center' });
  
  // Highlight the session type
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(34, 34, 34);
  doc.text(textLine2.toUpperCase(), width / 2, logoYStart + 46, { align: 'center' });
  
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(80, 80, 80);
  doc.text(textLine3, width / 2, logoYStart + 52, { align: 'center' });

  // 11. Footer details: Date and Signatures
  // Get date string
  let displayDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  if (dateInput) {
    const sec = dateInput.seconds || (dateInput._seconds) || (typeof dateInput === 'object' && dateInput.seconds);
    const d = sec ? new Date(sec * 1000) : new Date(dateInput);
    if (!isNaN(d.getTime())) {
      displayDate = d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    }
  }

  // Date on bottom left
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 110);
  doc.text('DATE OF ISSUANCE', 35, height - 34);
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(34, 34, 34);
  doc.text(displayDate, 35, height - 26);
  
  // Thin line below date
  doc.setDrawColor(226, 221, 213);
  doc.setLineWidth(0.5);
  doc.line(35, height - 22, 95, height - 22);

  // Elegant Golden Target Seal in the middle
  doc.setDrawColor(212, 175, 55); // Gold color
  doc.setLineWidth(0.6);
  doc.circle(width / 2, height - 28, 12, 'S');
  doc.circle(width / 2, height - 28, 9, 'S');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(212, 175, 55);
  doc.text('ONX', width / 2, height - 29, { align: 'center' });
  doc.text('SEAL', width / 2, height - 25, { align: 'center' });

  // Signature on bottom right
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 110);
  doc.text('AUTHORIZED SIGNATURE', width - 95, height - 34);

  // Draw some elegant mock signature cursive text
  doc.setFont('Courier', 'bolditalic');
  doc.setFontSize(16);
  doc.setTextColor(255, 90, 31); // Accent signature color
  doc.text('Onx Sports Academy', width - 95, height - 27);

  // Thin line below signature
  doc.setDrawColor(226, 221, 213);
  doc.setLineWidth(0.5);
  doc.line(width - 95, height - 22, width - 35, height - 22);

  // Save the beautiful certificate
  const sanitizedFilename = customerName.toLowerCase().replace(/[^a-z0-9]/g, '_');
  doc.save(`certificate_${sanitizedFilename}.pdf`);
}
