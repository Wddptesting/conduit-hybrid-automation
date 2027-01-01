/**
 * Notion Integration Utility
 * 
 * AI-powered insights integration with Notion database.
 * Analyzes billing data and pushes insights to Notion for business intelligence.
 */

import { Invoice, Customer, Payment } from '../models/BillingModels';
import { calculateInvoiceBalance, isInvoiceOverdue, calculateCustomerBalance } from './billing-utils';

export interface NotionInsight {
  title: string;
  type: 'trend' | 'anomaly' | 'recommendation';
  description: string;
  data: any;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high';
}

export interface NotionDatabaseEntry {
  properties: {
    Title: { title: [{ text: { content: string } }] };
    Type: { select: { name: string } };
    Description: { rich_text: [{ text: { content: string } }] };
    Priority: { select: { name: string } };
    Timestamp: { date: { start: string } };
    Data: { rich_text: [{ text: { content: string } }] };
  };
}

export class NotionIntegration {
  private apiKey: string;
  private databaseId: string;

  constructor(apiKey?: string, databaseId?: string) {
    this.apiKey = apiKey || process.env.NOTION_API_KEY || '';
    this.databaseId = databaseId || process.env.NOTION_DATABASE_ID || '';
  }

  /**
   * Analyze billing data and generate AI insights.
   * Amounts are never added across currencies and cancelled invoices are not counted as revenue or debt.
   */
  async analyzeBillingData(invoices: Invoice[], customers: Customer[], payments: Payment[]): Promise<NotionInsight[]> {
    const insights: NotionInsight[] = [];
    const billableInvoices = invoices.filter(invoice => invoice.status !== 'cancelled');

    // Analyze buying trends
    for (const [currency, currencyInvoices] of this.groupByCurrency(billableInvoices)) {
      insights.push(...this.analyzeBuyingTrends(currencyInvoices, customers, currency));
    }

    // Detect invoice anomalies
    const anomalies = this.detectInvoiceAnomalies(billableInvoices, payments);
    insights.push(...anomalies);

    // Generate recommendations
    const recommendations = this.generateRecommendations(invoices, customers, payments);
    insights.push(...recommendations);

    return insights;
  }

  /**
   * Analyze customer buying patterns and trends for invoices in one currency
   */
  private analyzeBuyingTrends(invoices: Invoice[], customers: Customer[], currency: string): NotionInsight[] {
    const insights: NotionInsight[] = [];
    
    // Calculate revenue by customer
    const customerRevenue = new Map<string, number>();
    invoices.forEach(invoice => {
      const current = customerRevenue.get(invoice.customerId) || 0;
      customerRevenue.set(invoice.customerId, current + invoice.total);
    });

    // Find top customers
    const sortedCustomers = Array.from(customerRevenue.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    if (sortedCustomers.length > 0) {
      insights.push({
        title: `Top Customer Revenue Analysis (${currency})`,
        type: 'trend',
        description: `Identified top ${sortedCustomers.length} revenue-generating customers`,
        data: sortedCustomers.map(([customerId, revenue]) => ({
          customer: customers.find(c => c.id === customerId)?.name || customerId,
          revenue: revenue,
          currency
        })),
        timestamp: new Date(),
        priority: 'medium'
      });
    }

    // Analyze monthly revenue trends
    const monthlyRevenue = this.calculateMonthlyRevenue(invoices);
    if (monthlyRevenue.length > 1) {
      const growthRate = this.calculateGrowthRate(monthlyRevenue);
      insights.push({
        title: `Monthly Revenue Trend (${currency})`,
        type: 'trend',
        description: growthRate === 0
          ? 'Revenue unchanged'
          : `Revenue ${growthRate > 0 ? 'growing' : 'declining'} at ${Math.abs(growthRate).toFixed(2)}% rate`,
        data: {
          currency,
          monthlyData: monthlyRevenue,
          growthRate: growthRate,
          trend: growthRate === 0 ? 'flat' : growthRate > 0 ? 'upward' : 'downward'
        },
        timestamp: new Date(),
        priority: growthRate >= 0 ? 'low' : 'high'
      });
    }

    return insights;
  }

  /**
   * Detect anomalies in invoice data
   */
  private detectInvoiceAnomalies(invoices: Invoice[], payments: Payment[]): NotionInsight[] {
    const insights: NotionInsight[] = [];
    
    // Detect overdue invoices
    const overdueInvoices = invoices.filter(invoice => isInvoiceOverdue(invoice));
    if (overdueInvoices.length > 0) {
      insights.push({
        title: 'Overdue Invoice Alert',
        type: 'anomaly',
        description: `${overdueInvoices.length} invoices are overdue and require immediate attention`,
        data: overdueInvoices.map(invoice => ({
          invoiceNumber: invoice.invoiceNumber,
          customer: invoice.customerId,
          amount: invoice.total,
          daysOverdue: Math.floor((Date.now() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24)),
          currency: invoice.currency
        })),
        timestamp: new Date(),
        priority: 'high'
      });
    }

    // Detect unusually large invoices
    for (const [currency, currencyInvoices] of this.groupByCurrency(invoices)) {
      const averageInvoice = currencyInvoices.reduce((sum, inv) => sum + inv.total, 0) / currencyInvoices.length;
      const largeInvoices = currencyInvoices.filter(inv => inv.total > averageInvoice * 3);
      if (largeInvoices.length > 0) {
        insights.push({
          title: `Large Invoice Detection (${currency})`,
          type: 'anomaly',
          description: `${largeInvoices.length} invoices are significantly larger than average`,
          data: largeInvoices.map(invoice => ({
            invoiceNumber: invoice.invoiceNumber,
            customer: invoice.customerId,
            amount: invoice.total,
            average: averageInvoice,
            multiplier: (invoice.total / averageInvoice).toFixed(2),
            currency
          })),
          timestamp: new Date(),
          priority: 'medium'
        });
      }
    }

    // Detect payment delays
    const delayedPayments = this.detectPaymentDelays(invoices, payments);
    if (delayedPayments.length > 0) {
      insights.push({
        title: 'Payment Delay Pattern',
        type: 'anomaly',
        description: 'Detected consistent payment delays from certain customers',
        data: delayedPayments,
        timestamp: new Date(),
        priority: 'medium'
      });
    }

    return insights;
  }

  /**
   * Generate business recommendations
   */
  private generateRecommendations(invoices: Invoice[], customers: Customer[], payments: Payment[]): NotionInsight[] {
    const insights: NotionInsight[] = [];
    
    // Customer retention recommendations
    const inactiveCustomers = this.findInactiveCustomers(customers, invoices);
    if (inactiveCustomers.length > 0) {
      insights.push({
        title: 'Customer Re-engagement Opportunity',
        type: 'recommendation',
        description: `Consider re-engagement campaigns for ${inactiveCustomers.length} inactive customers`,
        data: inactiveCustomers.map(customer => ({
          customer: customer.name,
          lastInvoiceDate: this.getLastInvoiceDate(customer.id, invoices),
          potentialRevenue: this.estimatePotentialRevenue(customer)
        })),
        timestamp: new Date(),
        priority: 'medium'
      });
    }

    // Cash flow optimization, without cancelled invoices and the payments for them
    const cancelledIds = new Set(invoices.filter(inv => inv.status === 'cancelled').map(inv => inv.id));
    const billableInvoices = invoices.filter(inv => !cancelledIds.has(inv.id));
    const billablePayments = payments.filter(p => !cancelledIds.has(p.invoiceId));
    for (const [currency, currencyInvoices] of this.groupByCurrency(billableInvoices)) {
      const currencyPayments = billablePayments.filter(p => p.currency === currency);
      const cashFlowInsights = this.analyzeCashFlow(currencyInvoices, currencyPayments);
      if (cashFlowInsights) {
        insights.push({
          title: `Cash Flow Optimization (${currency})`,
          type: 'recommendation',
          description: cashFlowInsights.description,
          data: { currency, ...cashFlowInsights.data },
          timestamp: new Date(),
          priority: 'high'
        });
      }
    }

    return insights;
  }

  /**
   * Push insights to Notion database
   */
  async pushInsightsToNotion(insights: NotionInsight[]): Promise<void> {
    if (!this.apiKey || !this.databaseId) {
      console.warn('Notion API credentials not configured. Skipping insight push.');
      return;
    }

    for (const insight of insights) {
      try {
        const notionEntry = this.convertToNotionEntry(insight);
        await this.createNotionPage(notionEntry);
        console.log(`✅ Pushed insight to Notion: ${insight.title}`);
      } catch (error) {
        console.error(`❌ Failed to push insight to Notion: ${insight.title}`, error);
      }
    }
  }

  /**
   * Convert insight to Notion database entry format
   */
  private convertToNotionEntry(insight: NotionInsight): NotionDatabaseEntry {
    return {
      properties: {
        Title: {
          title: [{ text: { content: insight.title } }]
        },
        Type: {
          select: { name: insight.type }
        },
        Description: {
          rich_text: [{ text: { content: insight.description } }]
        },
        Priority: {
          select: { name: insight.priority }
        },
        Timestamp: {
          date: { start: insight.timestamp.toISOString() }
        },
        Data: {
          rich_text: [{ text: { content: JSON.stringify(insight.data, null, 2) } }]
        }
      }
    };
  }

  /**
   * Create Notion page (stub implementation)
   */
  private async createNotionPage(entry: NotionDatabaseEntry): Promise<void> {
    // This would make actual API call to Notion in production
    // For now, we'll simulate the API call
    console.log('📡 Simulating Notion API call...');
    console.log('📝 Creating page with properties:', JSON.stringify(entry.properties, null, 2));
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Simulate success
    console.log('✅ Notion page created successfully');
  }

  // Helper methods

  private groupByCurrency(invoices: Invoice[]): Map<string, Invoice[]> {
    const groups = new Map<string, Invoice[]>();
    invoices.forEach(invoice => {
      groups.set(invoice.currency, [...(groups.get(invoice.currency) || []), invoice]);
    });
    return groups;
  }

  private calculateMonthlyRevenue(invoices: Invoice[]): Array<{ month: string; revenue: number }> {
    const monthlyData = new Map<string, number>();
    
    invoices.forEach(invoice => {
      const date = new Date(invoice.issueDate);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const current = monthlyData.get(monthKey) || 0;
      monthlyData.set(monthKey, current + invoice.total);
    });

    return Array.from(monthlyData.entries())
      .map(([month, revenue]) => ({ month, revenue }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  private calculateGrowthRate(monthlyData: Array<{ month: string; revenue: number }>): number {
    if (monthlyData.length < 2) return 0;
    
    const current = monthlyData[monthlyData.length - 1].revenue;
    const previous = monthlyData[monthlyData.length - 2].revenue;
    
    if (previous === 0) return current > 0 ? 100 : 0;
    
    return ((current - previous) / previous) * 100;
  }

  private detectPaymentDelays(invoices: Invoice[], payments: Payment[]): any[] {
    const delays: any[] = [];
    
    invoices.forEach(invoice => {
      const invoicePayments = payments.filter(
        p => p.invoiceId === invoice.id && p.status === 'completed' && p.currency === invoice.currency
      );
      const totalPaid = invoicePayments.reduce((sum, p) => sum + p.amount, 0);
      
      if (totalPaid < invoice.total) {
        const daysLate = Math.floor((Date.now() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysLate > 0) {
          delays.push({
            invoiceId: invoice.id,
            customerId: invoice.customerId,
            amountDue: invoice.total - totalPaid,
            currency: invoice.currency,
            daysLate: daysLate
          });
        }
      }
    });

    return delays;
  }

  private findInactiveCustomers(customers: Customer[], invoices: Invoice[]): Customer[] {
    const activeCustomerIds = new Set(invoices.map(inv => inv.customerId));
    return customers.filter(customer => !activeCustomerIds.has(customer.id));
  }

  private getLastInvoiceDate(customerId: string, invoices: Invoice[]): Date | null {
    const customerInvoices = invoices.filter(inv => inv.customerId === customerId);
    if (customerInvoices.length === 0) return null;
    
    return customerInvoices
      .map(inv => inv.issueDate)
      .sort((a, b) => b.getTime() - a.getTime())[0];
  }

  private estimatePotentialRevenue(customer: Customer): number {
    // Simple estimation based on customer currency and status
    const baseRevenue = customer.currency === 'USD' ? 1000 : 500;
    return customer.status === 'active' ? baseRevenue : baseRevenue * 0.5;
  }

  private analyzeCashFlow(invoices: Invoice[], payments: Payment[]): { description: string; data: any } | null {
    const totalReceivable = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalReceived = payments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);
    
    const cashFlowRatio = totalReceived / totalReceivable;
    
    if (cashFlowRatio < 0.8) {
      return {
        description: 'Cash flow optimization needed - low collection rate detected',
        data: {
          totalReceivable,
          totalReceived,
          collectionRate: cashFlowRatio,
          recommendations: [
            'Review credit terms for high-risk customers',
            'Implement stricter payment follow-up procedures',
            'Consider offering early payment discounts'
          ]
        }
      };
    }
    
    return null;
  }
}

/**
 * AI Insights Generator - Main function to run analysis
 */
export async function generateBillingInsights(
  invoices: Invoice[], 
  customers: Customer[], 
  payments: Payment[]
): Promise<void> {
  console.log('🤖 AI Insights Generator: Analyzing billing data...');
  
  const notion = new NotionIntegration();
  const insights = await notion.analyzeBillingData(invoices, customers, payments);
  
  console.log(`📊 Generated ${insights.length} insights:`);
  insights.forEach((insight, index) => {
    console.log(`  ${index + 1}. ${insight.title} (${insight.type}) - ${insight.priority} priority`);
  });
  
  // Push to Notion (would require actual API credentials)
  await notion.pushInsightsToNotion(insights);
  
  console.log('✅ AI insights analysis complete!');
}