import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

interface NFEServiceConfig {
  homologation: boolean; // true for development, false for production
  cnpj: string;
  inscricaoEstadual: string;
  nomeFantasia: string;
  razaoSocial: string;
  endereco: {
    logradouro: string;
    numero: string;
    bairro: string;
    municipio: string;
    uf: string;
    cep: string;
  };
}

interface NFEData {
  id: string;
  number: string;
  amount: number;
  clientName?: string;
  clientCnpj?: string;
  issueDate: Date;
  dueDate?: Date;
  description?: string;
  userId: string;
}

interface NFEGenerationResult {
  success: boolean;
  nfeNumber?: string;
  verificationCode?: string;
  xmlUrl?: string;
  pdfUrl?: string;
  error?: string;
  status: 'pending' | 'authorized' | 'rejected' | 'error';
}

class NFEService {
  private prisma: PrismaClient;
  private config: NFEServiceConfig;

  constructor() {
    this.prisma = new PrismaClient();
    this.config = {
      homologation: process.env.NODE_ENV !== 'production',
      cnpj: process.env.COMPANY_CNPJ || '',
      inscricaoEstadual: process.env.COMPANY_IE || 'ISENTO',
      nomeFantasia: process.env.COMPANY_NAME_FANTASY || 'MEIControl',
      razaoSocial: process.env.COMPANY_NAME || 'MEIControl Serviços Digitais Ltda',
      endereco: {
        logradouro: process.env.COMPANY_ADDRESS || 'Rua das Flores',
        numero: process.env.COMPANY_NUMBER || '123',
        bairro: process.env.COMPANY_NEIGHBORHOOD || 'Centro',
        municipio: process.env.COMPANY_CITY || 'São Paulo',
        uf: process.env.COMPANY_STATE || 'SP',
        cep: process.env.COMPANY_ZIPCODE || '01234-567',
      },
    };
  }

  /**
   * Generate NF-e for an invoice
   */
  async generateNFE(invoiceData: NFEData): Promise<NFEGenerationResult> {
    try {
      // Validate invoice data
      const validation = this.validateInvoiceData(invoiceData);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
          status: 'error',
        };
      }

      // Get user business information
      const userBusiness = await this.prisma.business.findUnique({
        where: { userId: invoiceData.userId },
        include: { user: true },
      });

      if (!userBusiness) {
        return {
          success: false,
          error: 'Business information not found',
          status: 'error',
        };
      }

      // Generate NF-e XML
      const xmlContent = await this.generateNFEXml(invoiceData, userBusiness);

      // In a real implementation, this would send the XML to the SEFAZ (Secretaria da Fazenda)
      // For now, we'll simulate the process
      const nfeResult = await this.submitToSEFAZ(xmlContent);

      if (nfeResult.success) {
        // Update invoice with NF-e information
        await this.prisma.invoice.update({
          where: { id: invoiceData.id },
          data: {
            status: 'paid', // NF-e generated successfully
            xmlUrl: nfeResult.xmlUrl,
          },
        });

        return {
          success: true,
          nfeNumber: nfeResult.nfeNumber,
          verificationCode: nfeResult.verificationCode,
          xmlUrl: nfeResult.xmlUrl,
          pdfUrl: nfeResult.pdfUrl,
          status: 'authorized',
        };
      } else {
        // Update invoice status to rejected
        await this.prisma.invoice.update({
          where: { id: invoiceData.id },
          data: { status: 'cancelled' },
        });

        return {
          success: false,
          error: nfeResult.error,
          status: 'rejected',
        };
      }
    } catch (error) {
      console.error('Error generating NF-e:', error);
      return {
        success: false,
        error: 'Internal error generating NF-e',
        status: 'error',
      };
    }
  }

  /**
   * Validate invoice data for NF-e generation
   */
  private validateInvoiceData(invoiceData: NFEData): { isValid: boolean; error?: string } {
    // Check required fields
    if (!invoiceData.clientName || invoiceData.clientName.trim().length === 0) {
      return { isValid: false, error: 'Client name is required for NF-e generation' };
    }

    if (!invoiceData.clientCnpj || invoiceData.clientCnpj.trim().length === 0) {
      return { isValid: false, error: 'Client CNPJ is required for NF-e generation' };
    }

    // Validate CNPJ format (simplified validation)
    const cnpjRegex = /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/;
    if (!cnpjRegex.test(invoiceData.clientCnpj)) {
      return { isValid: false, error: 'Invalid CNPJ format. Use XX.XXX.XXX/XXXX-XX' };
    }

    // Validate amount
    if (invoiceData.amount <= 0) {
      return { isValid: false, error: 'Invoice amount must be greater than 0' };
    }

    return { isValid: true };
  }

  /**
   * Generate NF-e XML content
   */
  private async generateNFEXml(invoiceData: NFEData, userBusiness: any): Promise<string> {
    const nfeNumber = await this.generateNFENumber();
    const verificationCode = this.generateVerificationCode();
    const invoiceDate = invoiceData.issueDate.toISOString().split('T')[0];

    // Simplified NF-e XML structure
    // In a real implementation, this would follow the official NF-e layout
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe xmlns="http://www.portalfiscal.inf.br/nfe">
    <infNFe Id="NFe${nfeNumber}" versao="4.00">
      <ide>
        <cUF>${this.getStateCode(userBusiness.state || 'SP')}</cUF>
        <cNF>${verificationCode}</cNF>
        <natOp>Venda</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>${nfeNumber}</nNF>
        <dhEmi>${invoiceDate}T12:00:00-03:00</dhEmi>
        <tpNF>1</tpNF>
        <idDest>1</idDest>
        <cMunFG>3550308</cMunFG>
        <tpImp>1</tpImp>
        <tpEmis>1</tpEmis>
        <cDV>1</cDV>
        <tpAmb>${this.config.homologation ? '2' : '1'}</tpAmb>
        <finNFe>1</finNFe>
        <indFinal>1</indFinal>
        <indPres>9</indPres>
        <procEmi>0</procEmi>
        <verProc>MEIControl v1.0</verProc>
      </ide>
      <emit>
        <CNPJ>${this.cleanCNPJ(this.config.cnpj)}</CNPJ>
        <xNome>${this.config.razaoSocial}</xNome>
        <xFant>${this.config.nomeFantasia}</xFant>
        <enderEmit>
          <xLgr>${this.config.endereco.logradouro}</xLgr>
          <nro>${this.config.endereco.numero}</nro>
          <xBairro>${this.config.endereco.bairro}</xBairro>
          <cMun>3550308</cMun>
          <xMun>${this.config.endereco.municipio}</xMun>
          <UF>${this.config.endereco.uf}</UF>
          <CEP>${this.cleanCNPJ(this.config.endereco.cep)}</CEP>
          <cPais>1058</cPais>
          <xPais>Brasil</xPais>
        </enderEmit>
        <IE>${this.config.inscricaoEstadual}</IE>
        <CRT>1</CRT>
      </emit>
      <dest>
        <CNPJ>${this.cleanCNPJ(invoiceData.clientCnpj!)}</CNPJ>
        <xNome>${invoiceData.clientName}</xNome>
        <indIEDest>9</indIEDest>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>1</cProd>
          <cEAN/>
          <xProd>${invoiceData.description || 'Serviços prestados'}</xProd>
          <NCM>00</NCM>
          <CFOP>5933</CFOP>
          <uCom>UN</uCom>
          <qCom>1</qCom>
          <vUnCom>${invoiceData.amount.toFixed(2)}</vUnCom>
          <vProd>${invoiceData.amount.toFixed(2)}</vProd>
        </prod>
        <imposto>
          <ICMS>
            <ICMSSN101>
              <orig>0</orig>
              <CSOSN>101</CSOSN>
              <pICMS>0.00</pICMS>
              <vICMS>0.00</vICMS>
            </ICMSSN101>
          </ICMS>
          <PIS>
            <PISNT>
              <CST>07</CST>
            </PISNT>
          </PIS>
          <COFINS>
            <COFINSNT>
              <CST>07</CST>
            </COFINSNT>
          </COFINS>
        </imposto>
      </det>
      <total>
        <ICMSTot>
          <vBC>0.00</vBC>
          <vICMS>0.00</vICMS>
          <vICMSDeson>0.00</vICMSDeson>
          <vFCP>0.00</vFCP>
          <vBCST>0.00</vBCST>
          <vST>0.00</vST>
          <vFCPST>0.00</vFCPST>
          <vFCPSTRet>0.00</vFCPSTRet>
          <vProd>${invoiceData.amount.toFixed(2)}</vProd>
          <vFrete>0.00</vFrete>
          <vSeg>0.00</vSeg>
          <vDesc>0.00</vDesc>
          <vII>0.00</vII>
          <vIPI>0.00</vIPI>
          <vIPIDevol>0.00</vIPIDevol>
          <vPIS>0.00</vPIS>
          <vCOFINS>0.00</vCOFINS>
          <vOutro>0.00</vOutro>
          <vNF>${invoiceData.amount.toFixed(2)}</vNF>
        </ICMSTot>
      </total>
      <transp>
        <modFrete>9</modFrete>
      </transp>
      <pag>
        <detPag>
          <indPag>0</indPag>
          <tPag>01</tPag>
          <vPag>${invoiceData.amount.toFixed(2)}</vPag>
        </detPag>
      </pag>
    </infNFe>
    <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
      <!-- Digital signature would go here in production -->
    </Signature>
  </NFe>
  <protNFe versao="4.00">
    <!-- Protocol would be added here after SEFAZ authorization -->
  </protNFe>
</nfeProc>`;

    return xml;
  }

  /**
   * Submit NF-e to SEFAZ (simulated)
   */
  private async submitToSEFAZ(xmlContent: string): Promise<{
    success: boolean;
    nfeNumber?: string;
    verificationCode?: string;
    xmlUrl?: string;
    pdfUrl?: string;
    error?: string;
  }> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // In development/homologation, always succeed
    if (this.config.homologation) {
      const nfeNumber = await this.generateNFENumber();
      const verificationCode = this.generateVerificationCode();
      
      return {
        success: true,
        nfeNumber,
        verificationCode,
        xmlUrl: `https://api.meicontrol.com/nfe/xml/${nfeNumber}`,
        pdfUrl: `https://api.meicontrol.com/nfe/pdf/${nfeNumber}`,
      };
    }

    // In production, this would make actual API calls to SEFAZ
    // For now, we'll simulate a 90% success rate
    if (Math.random() > 0.1) {
      const nfeNumber = await this.generateNFENumber();
      const verificationCode = this.generateVerificationCode();
      
      return {
        success: true,
        nfeNumber,
        verificationCode,
        xmlUrl: `https://api.meicontrol.com/nfe/xml/${nfeNumber}`,
        pdfUrl: `https://api.meicontrol.com/nfe/pdf/${nfeNumber}`,
      };
    } else {
      return {
        success: false,
        error: 'SEFAZ rejection: Invalid taxpayer information',
      };
    }
  }

  /**
   * Generate unique NF-e number
   */
  private async generateNFENumber(): Promise<string> {
    // In a real implementation, this would query the database for the last number
    // and increment it. For now, we'll generate a random 9-digit number.
    const number = Math.floor(Math.random() * 900000000) + 100000000;
    return number.toString();
  }

  /**
   * Generate verification code
   */
  private generateVerificationCode(): string {
    return Math.random().toString(36).substring(2, 9).toUpperCase();
  }

  /**
   * Get state code from state abbreviation
   */
  private getStateCode(uf: string): string {
    const stateCodes: { [key: string]: string } = {
      'AC': '12', 'AL': '27', 'AP': '16', 'AM': '13', 'BA': '29',
      'CE': '23', 'DF': '53', 'ES': '32', 'GO': '52', 'MA': '21',
      'MT': '51', 'MS': '50', 'MG': '31', 'PA': '15', 'PB': '25',
      'PR': '41', 'PE': '26', 'PI': '22', 'RJ': '33', 'RN': '24',
      'RS': '43', 'RO': '11', 'RR': '14', 'SC': '42', 'SP': '35',
      'SE': '28', 'TO': '17'
    };
    return stateCodes[uf] || '35'; // Default to SP
  }

  /**
   * Clean CNPJ/CEP string (remove special characters)
   */
  private cleanCNPJ(value: string): string {
    return value.replace(/[^\d]/g, '');
  }

  /**
   * Cancel NF-e
   */
  async cancelNFE(invoiceId: string, justification: string): Promise<{ success: boolean; error?: string }> {
    try {
      const invoice = await this.prisma.invoice.findUnique({
        where: { id: invoiceId },
      });

      if (!invoice) {
        return { success: false, error: 'Invoice not found' };
      }

      if (invoice.status !== 'paid') {
        return { success: false, error: 'Only authorized NF-e can be cancelled' };
      }

      // In a real implementation, this would send cancellation request to SEFAZ
      // For now, we'll just update the status
      await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: 'cancelled' },
      });

      return { success: true };
    } catch (error) {
      console.error('Error cancelling NF-e:', error);
      return { success: false, error: 'Internal error cancelling NF-e' };
    }
  }

  /**
    * Get NF-e status
    */
  async getNFEStatus(invoiceId: string): Promise<{ status: string; authorized?: boolean }> {
    try {
      const invoice = await this.prisma.invoice.findUnique({
        where: { id: invoiceId },
      });

      if (!invoice) {
        return { status: 'not_found' };
      }

      return {
        status: invoice.status,
        authorized: invoice.status === 'paid',
      };
    } catch (error) {
      console.error('Error getting NF-e status:', error);
      return { status: 'error' };
    }
  }

  /**
   * Get NF-e statistics for a user
   */
  async getNFEStats(userId: string, period?: string): Promise<{
    total: number;
    authorized: number;
    pending: number;
    cancelled: number;
    totalValue: number;
    period?: string;
  }> {
    try {
      const whereClause: any = { userId };
      
      if (period) {
        // Parse period (YYYY-MM format)
        const [year, month] = period.split('-');
        const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        const endDate = new Date(parseInt(year), parseInt(month), 0);
        
        whereClause.issueDate = {
          gte: startDate,
          lte: endDate,
        };
      }

      const invoices = await this.prisma.invoice.findMany({
        where: whereClause,
      });

      const stats = {
        total: invoices.length,
        authorized: invoices.filter(inv => inv.status === 'paid').length,
        pending: invoices.filter(inv => inv.status === 'pending').length,
        cancelled: invoices.filter(inv => inv.status === 'cancelled').length,
        totalValue: invoices.reduce((sum, inv) => sum + Number(inv.amount), 0),
        period,
      };

      return stats;
    } catch (error) {
      console.error('Error getting NF-e stats:', error);
      return {
        total: 0,
        authorized: 0,
        pending: 0,
        cancelled: 0,
        totalValue: 0,
      };
    }
  }

  /**
   * Validate NF-e recipient data
   */
  async validateRecipient(cnpj: string, name: string): Promise<{
    valid: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      // Clean CNPJ
      const cleanCNPJ = cnpj.replace(/[^\d]/g, '');
      
      // Basic CNPJ validation
      if (cleanCNPJ.length !== 14) {
        return { valid: false, error: 'CNPJ must have 14 digits' };
      }

      // Check for known invalid CNPJs
      const invalidCNPJs = [
        '00000000000000', '11111111111111', '22222222222222',
        '33333333333333', '444444444444444', '55555555555555',
        '66666666666666', '77777777777777', '88888888888888',
        '99999999999999'
      ];

      if (invalidCNPJs.includes(cleanCNPJ)) {
        return { valid: false, error: 'Invalid CNPJ' };
      }

      // In a real implementation, this would query the Receita Federal API
      // For now, we'll simulate validation
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Simulate successful validation
      return {
        valid: true,
        data: {
          cnpj: cleanCNPJ,
          name: name,
          status: 'active',
          address: {
            street: 'Rua Validada',
            number: '123',
            neighborhood: 'Centro',
            city: 'São Paulo',
            state: 'SP',
            zipCode: '01234-567',
          },
        },
      };
    } catch (error) {
      console.error('Error validating recipient:', error);
      return { valid: false, error: 'Validation service unavailable' };
    }
  }

  /**
   * Generate NF-e PDF (simulated)
   */
  async generatePDF(invoiceId: string): Promise<{ success: boolean; pdfUrl?: string; error?: string }> {
    try {
      const invoice = await this.prisma.invoice.findUnique({
        where: { id: invoiceId },
      });

      if (!invoice) {
        return { success: false, error: 'Invoice not found' };
      }

      if (invoice.status !== 'paid') {
        return { success: false, error: 'NF-e must be authorized to generate PDF' };
      }

      // Simulate PDF generation
      await new Promise(resolve => setTimeout(resolve, 2000));

      const pdfUrl = `https://api.meicontrol.com/nfe/pdf/${invoice.number}`;
      
      // Update invoice with PDF URL
      await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: { xmlUrl: pdfUrl }, // Using xmlUrl field for PDF storage
      });

      return { success: true, pdfUrl };
    } catch (error) {
      console.error('Error generating PDF:', error);
      return { success: false, error: 'Error generating PDF' };
    }
  }

  /**
   * Send NF-e by email
   */
  async sendByEmail(invoiceId: string, recipientEmail: string): Promise<{ success: boolean; error?: string }> {
    try {
      const invoice = await this.prisma.invoice.findUnique({
        where: { id: invoiceId },
      });

      if (!invoice) {
        return { success: false, error: 'Invoice not found' };
      }

      if (invoice.status !== 'paid') {
        return { success: false, error: 'NF-e must be authorized to send by email' };
      }

      // In a real implementation, this would use an email service
      // For now, we'll simulate the process
      await new Promise(resolve => setTimeout(resolve, 1500));

      console.log(`NF-e ${invoice.number} sent to ${recipientEmail}`);
      
      return { success: true };
    } catch (error) {
      console.error('Error sending NF-e by email:', error);
      return { success: false, error: 'Error sending NF-e by email' };
    }
  }

  /**
   * Get NF-e templates
   */
  async getTemplates(userId: string): Promise<Array<{
    id: string;
    name: string;
    templateDescription: string;
    clientName: string;
    clientCnpj: string;
    description: string;
    category: string;
    isDefault: boolean;
  }>> {
    try {
      // In a real implementation, this would query a templates table
      // For now, return default templates
      return [
        {
          id: '1',
          name: 'Serviços de Consultoria',
          templateDescription: 'Template para emissão de NF-e de serviços de consultoria',
          clientName: '',
          clientCnpj: '',
          description: 'Prestação de serviços de consultoria especializada',
          category: 'Serviços',
          isDefault: true,
        },
        {
          id: '2',
          name: 'Venda de Produtos',
          templateDescription: 'Template para emissão de NF-e de venda de produtos',
          clientName: '',
          clientCnpj: '',
          description: 'Venda de mercadorias',
          category: 'Vendas',
          isDefault: false,
        },
        {
          id: '3',
          name: 'Desenvolvimento de Software',
          templateDescription: 'Template para emissão de NF-e de desenvolvimento de software',
          clientName: '',
          clientCnpj: '',
          description: 'Desenvolvimento de sistemas e aplicativos',
          category: 'Serviços',
          isDefault: false,
        },
      ];
    } catch (error) {
      console.error('Error getting NF-e templates:', error);
      return [];
    }
  }
}

export { NFEService, type NFEData, type NFEGenerationResult, type NFEServiceConfig };