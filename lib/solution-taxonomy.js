'use strict';

module.exports = [
  {
    slug: 'education', title: 'Education and university solutions',
    description: 'Find BGM tools for school fee records, university bursary workflows, and educational practice.',
    topics: [
      {
        slug: 'university-bursary-software', title: 'University bursary software',
        description: 'Compare tools for receipts, student accounts, budget control, and evidence of collections reaching the bank.',
        products: ['campus-bursary-full-excel', 'campus-bursary-package-a', 'campus-bursary-package-b', 'campus-bursary-documents', 'bgm-collections-bank'],
        faq: ['Where can I compare the Campus editions?', 'The Campus Bursary page compares the Excel packages. The product pages explain each package’s workflow and file requirements.'],
        resource: ['/campus-bursary.html', 'Compare the Campus Excel editions']
      },
      {
        slug: 'school-fees-management', title: 'School fees management',
        description: 'Keep expected school fees, incoming payments and outstanding balances in a reviewable process.',
        products: ['school-fee-reconciliation'],
        compatibility: 'The school fees workbook was tested in Windows desktop Excel 16.0, build 13127. Check the product details for the separate browser app and its limitations.',
        faq: ['Can I review the system before buying?', 'Open the product details for the current package contents, compatibility and available previews.']
      },
      {
        slug: 'nursing-mathematics', title: 'Nursing mathematics practice',
        description: 'Find offline Excel practice for nursing mathematics, worked examples and simulated dosage calculations in educational scenarios.',
        products: ['nursing-mathematics-mastery'],
        compatibility: 'Requires desktop Excel. BGM verified the suite in Excel for Microsoft 365 on Windows.',
        faq: ['Can I use the workbook for patient care?', 'The workbook is for educational practice with synthetic scenarios. Use your institution’s approved clinical procedures for patient care.']
      },
      {
        slug: 'academic-research-tools', title: 'Academic research tools',
        description: 'Find tools for questionnaire design, data checking, scale scoring and research records.',
        products: ['questionnaire-research-design-alignment', 'questionnaire-data-checking', 'questionnaire-scale-scoring', 'herbal-plant-research-workbook'],
        faq: ['Which tool should I start with?', 'Choose the product that matches your stage of research. Compare planning materials with tools for checking an existing dataset or applying a documented scoring specification.']
      }
    ]
  },
  {
    slug: 'accounting-and-finance', title: 'Accounting and financial management',
    description: 'Compare BGM tools for budgeting, settlement review and customer balances.',
    topics: [
      {
        slug: 'excel-accounting-tools', title: 'Excel accounting tools',
        description: 'Plan cash flow and organise business records in Excel before reviewing receipts, costs or balances.',
        products: ['budget-cashflow-planning', 'contractor-cash-flow-planner', 'social-seller-bookkeeping', 'sales-settlement-reconciler'],
        faq: ['Do all these tools accept the same inputs?', 'Each tool has a different workflow. Check its supported inputs and Excel requirements on its product page.']
      },
      {
        slug: 'sales-to-bank-reconciliation', title: 'Sales-to-bank reconciliation',
        description: 'Compare sales records with bank or settlement exports and follow up on differences.',
        products: ['sales-to-bank-reconciliation-assistant', 'sales-settlement-reconciler', 'social-seller-bookkeeping'],
        faq: ['Does the Sales-to-Bank Assistant connect to my bank?', 'The published Windows utility works from Excel exports. You review suggested matches and export a reconciliation workbook.']
      },
      {
        slug: 'customer-debt-management', title: 'Customer debt management',
        description: 'Follow customer balances from sale or order through payment and review.',
        products: ['interactive-customer-sales-order-receivables', 'drinks-stock-customer-book'],
        faq: ['How do I choose between the products?', 'Compare the customer order and receivables workflow with the stock and customer-credit workflow shown on the Drinks Stock & Customer Book product page.']
      }
    ]
  },
  {
    slug: 'business-operations', title: 'Small-business management',
    description: 'Find practical tools for recurring payroll, sales records, job estimates and business planning.',
    topics: [
      {
        slug: 'payroll-and-payslips', title: 'Payroll and payslip automation',
        description: 'Organise monthly payroll records and prepare payslips with tools designed for small Nigerian employers.',
        products: ['nigeria-small-employer-payroll'],
        compatibility: 'Tested on Windows desktop Excel 16.0, build 13127. Check the product details for requirements of the optional Power Query edition.',
        faq: ['Can I see a payslip example?', 'BGM provides a sample payslip. The product page explains the workbook’s requirements and review steps.'],
        resource: ['/assets/payroll-sample-payslip.png', 'View the payslip sample']
      },
      {
        slug: 'offline-excel-business-software', title: 'Offline Excel business software',
        description: 'Compare workbook-based tools for sales performance, costing and day-to-day records.',
        products: ['interactive-sales-business-performance-tracker', 'bakery-recipe-costing', 'aluminium-job-costing', 'paint-job-ledger', 'batch-and-balance'],
        faq: ['Can I use every workbook in Excel Online?', 'Check the product’s compatibility notes before buying. Requirements and supported features vary by workbook.']
      }
    ]
  },
  {
    slug: 'inventory-and-retail', title: 'Inventory and retail management',
    description: 'Find tools for stock movements, reorder checks and connected customer-credit records.',
    topics: [{
      slug: 'inventory-and-reorder-management', title: 'Inventory and reorder management',
      description: 'Review stock movements and identify which items need attention before the next order.',
      products: ['interactive-inventory-stock', 'drinks-stock-customer-book'],
      faq: ['Which product should I start with?', 'Compare the general inventory workbook with the Drinks Stock & Customer Book if you also need to track customer balances or returnable containers.']
    }]
  },
  {
    slug: 'property-and-rent', title: 'Property and rental management',
    description: 'Compare rent records, payment allocation and owner payout workflows for property managers.',
    topics: [{
      slug: 'rental-property-management', title: 'Rental property management',
      description: 'Choose tools for rent and arrears, allocation of incoming payments, or reconciliation and owner reporting.',
      products: ['rental-income-arrears-ledger', 'rent-clear', 'rent-collection-owner-payout-manager', 'rental-payout-dashboard'],
      faq: ['Which tool fits a short-let payout workflow?', 'Start with the Rental Payout Dashboard product details for booking-platform payouts, bank receipts and owner statements.']
    }]
  },
  {
    slug: 'freelance-and-career', title: 'Freelance and professional development',
    description: 'Find guides and tools for starting freelance work, preparing applications and organising client work.',
    topics: [
      {
        slug: 'freelancer-business-management', title: 'Freelancer business management',
        description: 'Plan a service, prepare proposals and organise client work with practical BGM guides and tools.',
        products: ['first-upwork-client', 'ai-side-hustles', 'client-pack-assembler', 'smartquote-offline'],
        faq: ['Where do I start if I have no clients yet?', 'Start with the Upwork guide or AI Side Hustles Blueprint. Compare quotation and document tools when you have a repeatable client workflow.']
      },
      {
        slug: 'career-and-study-guides', title: 'Career and study guides',
        description: 'Prepare for remote job searches, scholarship applications and professional opportunities with BGM’s digital guides.',
        products: ['remote-job-2026-2027', 'scholarships-abroad', 'five-guide-bundle', '500-business-prompts'],
        faq: ['Can I compare a single guide with the bundle?', 'The Five-Guide Bundle product page lists the included guides so you can compare it with individual downloads.']
      }
    ]
  },
  {
    slug: 'document-and-excel-automation', title: 'Document and Excel automation',
    description: 'Explore repeatable workflows for quotes, document packs and specialist Excel tools.',
    topics: [
      {
        slug: 'invoice-and-pdf-automation', title: 'Invoice and PDF automation',
        description: 'Find tools for repeatable quotes, invoices, certificates and document packs.',
        products: ['smartquote-offline', 'furniture-quote-invoice', 'client-pack-assembler', 'training-certificate-generator', 'campus-bursary-documents'],
        faq: ['Does each tool produce the same document formats?', 'Open individual product details for supported inputs, output formats and Windows or Excel requirements.'],
        resource: ['/campus-documents.html', 'Explore Campus Bursary Documents and its samples']
      },
      {
        slug: 'custom-excel-solutions', title: 'Customized Excel solutions',
        description: 'Discuss a custom workbook or document workflow when your team needs a specific layout, data input or review process.',
        products: ['interactive-inventory-stock', 'budget-cashflow-planning', 'questionnaire-data-checking'],
        faq: ['What should I include in my enquiry?', 'Describe the recurring task, your current process and the result you need. BGM can discuss scope and suitability with you.'],
        resource: ['/services.html#quote', 'Explore BGM services and request a quote']
      }
    ]
  }
];
