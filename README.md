# AI Duplicate Document Detector

🔍 **Intelligent duplicate detection for documents using pHash comparison and OCR text analysis**

A powerful web-based tool that helps identify duplicate documents (PDFs and images) using a two-step analysis process: perceptual hash (pHash) comparison followed by OCR text similarity analysis.

## ✨ Features

### 🔄 2-Step Analysis Workflow
- **Step 1:** pHash calculation and comparison to find visually similar documents
- **Step 2:** OCR text extraction and similarity analysis for matched pairs

### 📊 Smart Detection
- **pHash Analysis:** Fast perceptual hash comparison for visual similarity
- **OCR Processing:** Extract and compare text content using AI
- **Threshold Control:** Adjustable sensitivity for both visual and text similarity
- **Color-coded Results:** 
  - 🟢 **Green:** Different (< threshold)
  - 🟡 **Yellow:** Similar (≥ threshold but < 95%)
  - 🔴 **Red:** Very Similar (≥ 95%)

### 🎯 User Experience
- **Real-time Progress:** Visual progress tracking with detailed status updates
- **Zoom & Compare:** Click any result to view side-by-side document comparison with zoom functionality
- **CSV Export:** Download analysis results for further processing
- **Responsive Design:** Works on desktop and mobile devices

### 🔧 Technical Features
- **Dual OCR Engines:** 
  - 🆓 **Tesseract.js** (Free, offline)
  - 💰 **Gemini API** (Paid, higher accuracy)
- **File Support:** PDF and image formats (PNG, JPG, etc.)
- **Real-time Filtering:** Adjust thresholds and see results update instantly

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v16 or higher)
- **Modern browser** with File System Access API support (Chrome/Edge recommended)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/BPhirarak/dup-inv-detector.git
   cd dup-inv-detector
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure OCR engines (optional):**
   
   For **Gemini API** (higher accuracy):
   - Create a `.env.local` file in the project root
   - Add your Gemini API key:
     ```
     VITE_API_KEY=your_gemini_api_key_here
     ```
   
   For **Tesseract.js** (free):
   - No configuration required - works offline

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   - Navigate to `http://localhost:5173`
   - Ensure you're using HTTPS for File System Access API

## 📖 How to Use

### Step-by-Step Guide

1. **📁 Select Document Folder**
   - Click "Select Document Folder"
   - Choose a folder containing PDF files and/or images
   - Supported formats: PDF, PNG, JPG, JPEG

2. **⚙️ Configure Settings**
   - **OCR Engine:** Choose between Tesseract.js (free) or Gemini API (paid)
   - **pHash Threshold:** Set visual similarity sensitivity (0-5)
   - **Text Similarity Threshold:** Set text comparison threshold (50-100%)

3. **🔍 Step 1: pHash Analysis**
   - Click "Step 1: pHash Analysis"
   - Wait for visual analysis to complete
   - Review potential duplicate pairs found

4. **📝 Step 2: OCR Text Analysis**
   - Click "Step 2: OCR Text Analysis" 
   - OCR will process only the matched pairs from Step 1
   - View color-coded similarity results

5. **📊 Review Results**
   - Browse the results table with color-coded similarity indicators
   - Click any row to view side-by-side comparison with zoom functionality
   - Download results as CSV for further analysis

### Color-Coded Results

| Color | Meaning | Similarity Range |
|-------|---------|------------------|
| 🟢 Green | Different | Below threshold |
| 🟡 Yellow | Similar | Threshold to 94% |
| 🔴 Red | Very Similar | 95% and above |

## 🛠️ Configuration

### pHash Threshold (Visual Similarity)
- **0:** Exact visual match only
- **1-2:** Very similar images
- **3-4:** Moderately similar
- **5:** Loose similarity (may include false positives)

### Text Similarity Threshold
- **50-70%:** Lenient matching
- **70-85%:** Moderate matching  
- **85-95%:** Strict matching
- **95%+:** Very strict (near-identical text)

## 🔧 Development

### Build for Production
```bash
npm run build
```

### Tech Stack
- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS
- **PDF Processing:** PDF.js
- **OCR:** Tesseract.js & Google Gemini API
- **Image Processing:** Canvas API for pHash calculation

### Project Structure
```
├── components/          # React components
│   ├── DetailedResultsTable.tsx
│   ├── ImageCompareModal.tsx
│   └── ...
├── services/           # Core services
│   ├── imageService.ts      # pHash calculation
│   ├── geminiService.ts     # Gemini API integration
│   └── tesseractService.ts  # Tesseract.js integration
├── types.ts           # TypeScript definitions
└── constants.ts       # App configuration
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Claude Code](https://claude.ai/code)
- Powered by [PDF.js](https://mozilla.github.io/pdf.js/) for PDF processing
- OCR capabilities by [Tesseract.js](https://tesseract.projectnaptha.com/) and [Google Gemini API](https://ai.google.dev/)

## 📞 Support

If you encounter any issues or have questions:
1. Check the [Issues](https://github.com/BPhirarak/dup-inv-detector/issues) page
2. Create a new issue with detailed information about your problem
3. Include browser type, file types, and any error messages

---

<div align="center">

**⭐ If this tool helps you, please consider giving it a star! ⭐**

</div>