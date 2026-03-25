'use client'

import { useState } from 'react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

export default function PdfDownloadButton({ targetId, fileName }: { targetId: string, fileName: string }) {
  const [loading, setLoading] = useState(false)

  const downloadPdf = async () => {
    setLoading(true)
    try {
      const element = document.getElementById(targetId)
      if (!element) return

      // Hide elements not needed in PDF (like action buttons)
      const noPrintElements = document.querySelectorAll('.no-print')
      noPrintElements.forEach((el) => {
        (el as HTMLElement).style.display = 'none'
      })

      // Ensure full height for capturing
      const originalHeight = element.style.height
      element.style.height = 'auto'

      const canvas = await html2canvas(element, {
        scale: 2, // higher resolution
        useCORS: true,
        backgroundColor: '#111827', // matching dark bg
      })

      // Restore elements
      noPrintElements.forEach((el) => {
        (el as HTMLElement).style.display = ''
      })
      element.style.height = originalHeight

      const imgData = canvas.toDataURL('image/png')
      
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
      pdf.save(`${fileName}.pdf`)
    } catch (error) {
      console.error('Failed to generate PDF', error)
      alert('Failed to generate PDF')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={downloadPdf}
      disabled={loading}
      className="btn-ghost text-sm flex items-center gap-2 no-print"
    >
      {loading ? (
        <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a9 9 0 11-6.219-8.56"/>
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
        </svg>
      )}
      {loading ? 'Generating...' : 'Download PDF'}
    </button>
  )
}
