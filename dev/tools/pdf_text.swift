// Prints the text of every page of a PDF with macOS PDFKit (for Chromium-made PDFs, where pdf_text.py prints nothing).
// Run: swift dev/tools/pdf_text.swift <file.pdf>
import PDFKit
let d = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
print("PAGES", d.pageCount)
for i in 0..<d.pageCount { print("=== page \(i+1)"); print(d.page(at:i)?.string ?? "") }
