import { Injectable } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import {
  ExpensesStatisticsOverview,
  StatisticsRangeFilter,
  ExpenseCategoryStatistics,
  ExpensesStatistics,
} from '../expenses-overview/dto/expense-overview.dto';
import { User } from '../users/entities/users.entity';
import PDFDocument from 'pdfkit';

// Palette mirrors the app's own brand tokens (features/theme/colors.ts) so
// exported files read as an extension of the app, not a generic report.
const COLORS = {
  primary: '#7C3AED',
  primaryLight: '#8b5cf6',
  income: '#059669',
  incomeBg: '#d1fae5',
  expense: '#dc2626',
  expenseBg: '#fee2e2',
  textDark: '#111827',
  textGray: '#6b7280',
  textLightGray: '#9ca3af',
  borderGray: '#e5e7eb',
  bgLight: '#f9fafb',
};

@Injectable()
export class FileExportService {
  constructor(private readonly i18n: I18nService) {}

  private async translateCategory(
    categoryCode: string,
    ownerId: string | null,
    lang: string,
  ): Promise<string> {
    if (!ownerId && categoryCode) {
      const translationKey = `export.categories.${categoryCode}`;
      try {
        const translated: string = await this.i18n.translate(translationKey, {
          lang,
        });
        return translated !== translationKey ? translated : categoryCode;
      } catch {
        return categoryCode;
      }
    }
    return categoryCode;
  }

  private async translateCategoryDescription(
    description: string,
    code: string,
    ownerId: string | null,
    lang: string,
  ): Promise<string> {
    if (!ownerId && code) {
      const translationKey = `export.categories.${code}`;
      try {
        const translated: string = await this.i18n.translate(translationKey, {
          lang,
        });
        return translated !== translationKey ? translated : description;
      } catch {
        return description;
      }
    }
    return description;
  }

  private async translateWallet(
    walletTitle: string,
    lang: string,
  ): Promise<string> {
    if (!walletTitle) return '';

    const normalized = walletTitle.toLowerCase().trim();

    const commonWallets: Record<string, string> = {
      main: 'export.wallets.main',
      'main wallet': 'export.wallets.main',
      savings: 'export.wallets.savings',
      cash: 'export.wallets.cash',
      credit: 'export.wallets.credit',
      'credit card': 'export.wallets.credit',
    };

    const translationKey = commonWallets[normalized];

    if (translationKey) {
      try {
        const translated: string = await this.i18n.translate(translationKey, {
          lang,
        });
        return translated !== translationKey ? translated : walletTitle;
      } catch {
        return walletTitle;
      }
    }

    return walletTitle;
  }

  // nestjs-i18n infers translate()'s return type from the call's context;
  // where there is none (e.g. inside array literals) it falls back to
  // `unknown`, so translations go through this typed wrapper instead.
  // translate() is synchronous: there is nothing to await.
  private tr(key: string, lang: string): string {
    return this.i18n.translate(key, { lang });
  }

  private buildPeriodText(
    filterRange: StatisticsRangeFilter,
    lang: string,
  ): string {
    if (!filterRange) return '';

    const formatName =
      filterRange.format === 'week'
        ? this.tr('export.pdf.weekly', lang)
        : filterRange.format === 'month'
          ? this.tr('export.pdf.monthly', lang)
          : this.tr('export.pdf.yearly', lang);

    let periodText = `${formatName} ${this.tr('export.pdf.report', lang)}`;

    if (filterRange.start && filterRange.end) {
      try {
        const startStr = filterRange.start.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const endStr = filterRange.end.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        periodText += ` • ${startStr} - ${endStr}`;
      } catch (error) {
        console.error('Error formatting dates:', error);
      }
    }

    return periodText;
  }

  async exportToCsv(
    overview: ExpensesStatisticsOverview,
    user: User,
    lang: string = 'en',
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    if (!user || !overview) {
      throw new Error('Invalid parameters for CSV export');
    }

    const expenses = overview?.expenses || [];
    const currencyCode = user.currency?.code || 'USD';
    const walletTitleRaw = expenses[0]?.walletTitle || '';

    const expensesAmount = overview.rangeTotalExpensesAmount || 0;
    const incomesAmount = overview.rangeTotalIncomesAmount || 0;
    const netBalance = incomesAmount - expensesAmount;

    const escape = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    const metaRow = (label: unknown, value: unknown) =>
      [escape(label), escape(value)].join(',');

    const reportTitle = this.tr('export.csv.reportTitle', lang);
    const walletLabel = this.tr('export.csv.wallet', lang);
    const periodLabel = this.tr('export.csv.period', lang);
    const generatedLabel = this.tr('export.csv.generated', lang);
    const summaryLabel = this.tr('export.csv.summary', lang);
    const totalIncomeLabel = this.tr('export.pdf.totalIncome', lang);
    const totalExpensesLabel = this.tr('export.pdf.totalExpenses', lang);
    const netBalanceLabel = this.tr('export.pdf.netBalance', lang);
    const transactionsLabel = this.tr('export.csv.transactions', lang);
    const walletTitle = await this.translateWallet(walletTitleRaw, lang);
    const periodText = this.buildPeriodText(overview.filterRange, lang);

    const metaLines = [
      escape(reportTitle),
      metaRow(walletLabel, walletTitle),
      metaRow(periodLabel, periodText),
      metaRow(generatedLabel, new Date().toLocaleString('en-US')),
      '',
      escape(summaryLabel),
      metaRow(totalIncomeLabel, `${incomesAmount.toFixed(2)} ${currencyCode}`),
      metaRow(
        totalExpensesLabel,
        `${expensesAmount.toFixed(2)} ${currencyCode}`,
      ),
      metaRow(netBalanceLabel, `${netBalance.toFixed(2)} ${currencyCode}`),
      metaRow(transactionsLabel, expenses.length),
      '',
    ];

    const header = [
      this.tr('export.csv.%s', lang),
      this.tr('export.csv.%s', lang),
      this.tr('export.csv.%s', lang),
      this.tr('export.csv.%s', lang),
      this.tr('export.csv.%s', lang),
      this.tr('export.csv.%s', lang),
      this.tr('export.csv.%s', lang),
    ];

    // Newest first, matching how the app itself lists transactions.
    const sortedExpenses = [...expenses].sort(
      (a, b) =>
        new Date(b?.date || 0).getTime() - new Date(a?.date || 0).getTime(),
    );

    const rows = await Promise.all(
      sortedExpenses.map(async (e) => {
        const categoryText = await this.translateCategory(
          e?.category?.code || '',
          e?.category?.ownerId || null,
          lang,
        );

        const walletText = await this.translateWallet(
          e?.walletTitle || '',
          lang,
        );

        return [
          e?.date || '',
          e?.description || '',
          (Number(e?.amount) || 0).toFixed(2),
          currencyCode,
          e?.isIncome
            ? this.tr('export.csv.income', lang)
            : this.tr('export.csv.expense', lang),
          categoryText,
          walletText,
        ];
      }),
    );

    const csv = [
      ...metaLines,
      header.join(','),
      ...rows.map((r) => r.map((v) => escape(v)).join(',')),
    ].join('\n');

    return {
      buffer: Buffer.from(csv, 'utf-8'),
      mimeType: 'text/csv',
      filename: `fleexo-statistics-${new Date().toISOString().split('T')[0]}.csv`,
    };
  }

  async exportToPdf(
    overview: ExpensesStatisticsOverview,
    user: User,
    lang: string = 'en',
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    if (!user || !overview) {
      throw new Error('Invalid parameters for PDF export');
    }

    const doc = new PDFDocument({
      margin: 50,
      size: 'A4',
      bufferPages: true,
    });
    const buffers: Uint8Array[] = [];

    return new Promise((resolve, reject) => {
      doc.on('data', (chunk: Uint8Array) => buffers.push(chunk));
      doc.on('end', () => {
        resolve({
          buffer: Buffer.concat(buffers.map((b) => Buffer.from(b))),
          mimeType: 'application/pdf',
          filename: `fleexo-analytics-${new Date().toISOString().split('T')[0]}.pdf`,
        });
      });
      doc.on('error', (err: Error) => reject(err));

      void (async () => {
        try {
          const walletTitle = overview.expenses?.[0]?.walletTitle || '';

          // ══════════════════ HEADER ══════════════════
          await this.drawHeader(doc, lang);

          // ══════════════════ PERIOD INFO ══════════════════
          this.drawPeriodInfo(doc, overview.filterRange, walletTitle, lang);

          // ══════════════════ SUMMARY CARDS ══════════════════
          this.drawSummaryCards(doc, overview, user, lang);

          if (doc.y + 20 < doc.page.height - 50) {
            doc.moveDown(0.4);
          }

          // ══════════════════ KEY METRICS ══════════════════
          this.drawKeyMetrics(doc, overview, user, lang);

          // ══════════════════ BAR CHART (EXPENSE vs INCOME) ══════════════════
          if (
            overview.expensesStatistics &&
            overview.expensesStatistics.rangePeriods &&
            overview.expensesStatistics.rangePeriods.length > 0
          ) {
            const barChartSpace = 400;
            if (doc.y + barChartSpace > doc.page.height - 50) {
              doc.addPage();
              doc.y = 50;
            } else if (doc.y + 30 < doc.page.height - 50) {
              doc.moveDown(0.6);
            }

            doc
              .fontSize(16)
              .font('Helvetica-Bold')
              .fillColor('#111827')
              .text(
                await this.i18n.translate('export.pdf.expensesIncomeTrend', {
                  lang,
                }),
                50,
                doc.y,
                { align: 'left' },
              );
            doc.moveDown(0.2);
            doc
              .fontSize(10)
              .font('Helvetica')
              .fillColor('#6b7280')
              .text(
                await this.i18n.translate('export.pdf.compareExpensesIncome', {
                  lang,
                }),
                50,
                doc.y,
              );
            doc.moveDown(0.4);

            const barChartUrl = this.generateModernBarChart(
              overview.expensesStatistics,
              user,
              lang,
            );
            try {
              const barChartImage = await this.fetchChartImage(barChartUrl);
              // Explicit x, but y left undefined so the image stays "in
              // document flow" and doc.y auto-advances past it — a numeric y
              // would freeze doc.y and make later content overlap the chart.
              doc.image(barChartImage, 50, undefined, {
                width: 495,
              });
            } catch (err) {
              console.error('Bar chart generation failed:', err);
              doc
                .fontSize(10)
                .fillColor(COLORS.expense)
                .text(
                  await this.i18n.translate('export.pdf.chartFailed', { lang }),
                  50,
                  doc.y,
                  { align: 'center', width: 495 },
                );
            }
          }

          // ══════════════════ PIE CHART & CATEGORIES ══════════════════
          const hasCategories =
            overview.expenseCategories && overview.expenseCategories.length > 0;

          if (hasCategories) {
            const spaceForPieChart = 420;

            if (doc.y + spaceForPieChart > doc.page.height - 50) {
              doc.addPage();
              doc.y = 50;
            } else if (doc.y + 40 < doc.page.height - 50) {
              doc.moveDown(0.8);
            }

            doc
              .fontSize(16)
              .font('Helvetica-Bold')
              .fillColor('#111827')
              .text(
                await this.i18n.translate('export.pdf.expenseBreakdown', {
                  lang,
                }),
                50,
                doc.y,
                { align: 'left' },
              );
            doc.moveDown(0.2);
            doc
              .fontSize(10)
              .font('Helvetica')
              .fillColor('#6b7280')
              .text(
                await this.i18n.translate('export.pdf.whereMoneyGoes', {
                  lang,
                }),
                50,
                doc.y,
              );
            doc.moveDown(0.4);

            const translatedCategories = await Promise.all(
              overview.expenseCategories.map(async (cat) => ({
                ...cat,
                translatedDescription: await this.translateCategoryDescription(
                  cat.description || '',
                  cat.code || '',
                  cat.ownerId || null,
                  lang,
                ),
              })),
            );

            const pieChartUrl = this.generateModernPieChart(
              translatedCategories,
              user,
            );
            try {
              const pieChartImage = await this.fetchChartImage(pieChartUrl);
              // Centered manually (x offset) rather than via `align: 'center'`,
              // which pdfkit only honors together with `fit`/`cover`. y is left
              // undefined (see the bar chart above) to keep it in document flow.
              doc.image(pieChartImage, 50 + (495 - 450) / 2, undefined, {
                width: 450,
              });
            } catch (err) {
              console.error('Pie chart generation failed:', err);
              doc
                .fontSize(10)
                .fillColor(COLORS.expense)
                .text(
                  await this.i18n.translate('export.pdf.chartFailed', { lang }),
                  50,
                  doc.y,
                  { align: 'center', width: 495 },
                );
            }

            const categoriesCount = overview.expenseCategories.length;
            const estimatedCategoryHeight = categoriesCount * 50;
            const spaceAvailable = doc.page.height - doc.y - 50;

            if (
              estimatedCategoryHeight > spaceAvailable &&
              spaceAvailable < 200
            ) {
              doc.addPage();
              doc.y = 50;
            } else if (doc.y + 40 < doc.page.height - 50) {
              doc.moveDown(0.8);
            }

            doc
              .fontSize(16)
              .font('Helvetica-Bold')
              .fillColor('#111827')
              .text(
                await this.i18n.translate('export.pdf.categoryDetails', {
                  lang,
                }),
                50,
                doc.y,
                { align: 'left' },
              );
            doc.moveDown(0.2);
            doc
              .fontSize(10)
              .font('Helvetica')
              .fillColor('#6b7280')
              .text(
                await this.i18n.translate('export.pdf.detailedBreakdown', {
                  lang,
                }),
                50,
                doc.y,
              );
            doc.moveDown(0.5);

            const totalAmount = overview.expenseCategories.reduce(
              (sum, cat) => sum + (cat?.totalAmount || 0),
              0,
            );

            for (let index = 0; index < translatedCategories.length; index++) {
              const category = translatedCategories[index];
              if (!category) continue;

              const percentage =
                totalAmount > 0
                  ? Math.round(
                      ((category.totalAmount || 0) / totalAmount) * 100,
                    )
                  : 0;

              this.drawModernCategoryBar(
                doc,
                category,
                percentage,
                user,
                index,
              );
            }
          }

          // ══════════════════ TRANSACTION DETAILS ══════════════════
          await this.drawTransactionsSection(doc, overview, user, lang);

          // ══════════════════ FOOTER (every page) ══════════════════
          this.drawFooters(doc, lang);

          doc.end();
        } catch (error) {
          console.error('PDF generation error:', error);
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      })();
    });
  }

  private async drawTransactionsSection(
    doc: typeof PDFDocument,
    overview: ExpensesStatisticsOverview,
    user: User,
    lang: string,
  ) {
    if (!doc || !overview || !user) return;

    try {
      const expenses = overview.expenses || [];

      if (doc.y + 60 < doc.page.height - 50) {
        doc.moveDown(0.8);
      } else {
        doc.addPage();
        doc.y = 50;
      }

      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .fillColor(COLORS.textDark)
        .text(
          await this.i18n.translate('export.pdf.transactionDetails', { lang }),
          50,
          doc.y,
          { align: 'left' },
        );
      doc.moveDown(0.2);
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor(COLORS.textGray)
        .text(
          await this.i18n.translate('export.pdf.transactionsListSubtitle', {
            lang,
          }),
          50,
          doc.y,
        );
      doc.moveDown(0.5);

      if (expenses.length === 0) {
        doc
          .fontSize(11)
          .font('Helvetica')
          .fillColor(COLORS.textGray)
          .text(
            await this.i18n.translate('export.pdf.noTransactions', { lang }),
            50,
            doc.y,
            { align: 'center', width: 495 },
          );
        return;
      }

      const columns = {
        date: { x: 50, width: 65 },
        description: { x: 115, width: 195 },
        category: { x: 310, width: 100 },
        amount: { x: 410, width: 85 },
      };
      const rowHeight = 24;
      const currencySymbol = user.currency?.symbol || '$';

      const dateLabel = this.tr('export.csv.date', lang);
      const descriptionLabel = this.tr('export.csv.description', lang);
      const categoryLabel = this.tr('export.csv.category', lang);
      const amountLabel = this.tr('export.csv.amount', lang);

      const drawTableHeader = () => {
        doc.save();
        doc.rect(50, doc.y, 445, rowHeight).fill(COLORS.bgLight);
        doc.restore();

        const headerY = doc.y + 7;
        doc
          .fontSize(9)
          .font('Helvetica-Bold')
          .fillColor(COLORS.textGray)
          .text(dateLabel, columns.date.x + 8, headerY, {
            width: columns.date.width - 8,
            lineBreak: false,
          })
          .text(descriptionLabel, columns.description.x, headerY, {
            width: columns.description.width,
            lineBreak: false,
          })
          .text(categoryLabel, columns.category.x, headerY, {
            width: columns.category.width,
            lineBreak: false,
          })
          .text(amountLabel, columns.amount.x, headerY, {
            width: columns.amount.width - 8,
            align: 'right',
            lineBreak: false,
          });

        doc.y += rowHeight;
      };

      drawTableHeader();

      const translatedExpenses = await Promise.all(
        expenses.map(async (e) => ({
          ...e,
          categoryText: await this.translateCategory(
            e?.category?.code || '',
            e?.category?.ownerId || null,
            lang,
          ),
        })),
      );

      for (let index = 0; index < translatedExpenses.length; index++) {
        const expense = translatedExpenses[index];
        if (!expense) continue;

        if (doc.y + rowHeight > doc.page.height - 50) {
          doc.addPage();
          doc.y = 50;
          drawTableHeader();
        }

        const rowY = doc.y;
        if (index % 2 === 0) {
          doc.save();
          doc.rect(50, rowY, 445, rowHeight).fill(COLORS.bgLight);
          doc.restore();
        }

        const dateStr = expense.date
          ? new Date(expense.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : '';
        const amountColor = expense.isIncome ? COLORS.income : COLORS.expense;
        const sign = expense.isIncome ? '+' : '-';
        const textY = rowY + 7;

        doc
          .fontSize(9)
          .font('Helvetica')
          .fillColor(COLORS.textDark)
          .text(dateStr, columns.date.x + 8, textY, {
            width: columns.date.width - 8,
            lineBreak: false,
          })
          .text(expense.description || '—', columns.description.x, textY, {
            width: columns.description.width,
            lineBreak: false,
            ellipsis: true,
          })
          .text(expense.categoryText || '', columns.category.x, textY, {
            width: columns.category.width,
            lineBreak: false,
            ellipsis: true,
          });

        doc
          .font('Helvetica-Bold')
          .fillColor(amountColor)
          .text(
            `${sign}${currencySymbol} ${Math.abs(Number(expense.amount) || 0).toFixed(2)}`,
            columns.amount.x,
            textY,
            {
              width: columns.amount.width - 8,
              align: 'right',
              lineBreak: false,
            },
          );

        doc.y = rowY + rowHeight;
      }
    } catch (error) {
      console.error('Error drawing transactions section:', error);
    }
  }

  private drawFooters(doc: typeof PDFDocument, lang: string) {
    if (!doc) return;

    try {
      const brandText = this.tr('export.pdf.footerBrand', lang);
      const pageLabel = this.tr('export.pdf.page', lang);
      const ofLabel = this.tr('export.pdf.of', lang);

      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);

        const footerY = doc.page.height - 32;

        // The footer sits below the page's normal content boundary
        // (page.maxY = height - bottom margin) by design. Any `.text()`
        // call with a `width` option — even `lineBreak: false` — runs
        // through pdfkit's LineWrapper, which checks y against maxY and
        // silently calls addPage() when it's exceeded. That inserted a
        // blank page after every single page once a footer was added, so
        // these calls deliberately omit `width` (right alignment is done
        // manually instead) to skip that codepath entirely.
        doc
          .fontSize(8)
          .font('Helvetica')
          .fillColor(COLORS.textLightGray)
          .text(brandText, 50, footerY, { lineBreak: false });

        const pageText = `${pageLabel} ${i - range.start + 1} ${ofLabel} ${range.count}`;
        doc.fontSize(8).font('Helvetica').fillColor(COLORS.textLightGray);
        const pageTextWidth = doc.widthOfString(pageText);
        doc.text(pageText, doc.page.width - 50 - pageTextWidth, footerY, {
          lineBreak: false,
        });
      }
    } catch (error) {
      console.error('Error drawing footers:', error);
    }
  }

  private async drawHeader(doc: typeof PDFDocument, lang: string) {
    if (!doc) return;

    try {
      const gradient = doc.linearGradient(0, 0, doc.page.width, 120);
      gradient.stop(0, COLORS.primary).stop(1, COLORS.primaryLight);
      doc.rect(0, 0, doc.page.width, 120).fill(gradient);

      doc
        .fontSize(13)
        .font('Helvetica-Bold')
        .fillColor('#ffffff')
        .text('FLEEXO', 50, 38, { characterSpacing: 2 });

      doc
        .fontSize(24)
        .font('Helvetica-Bold')
        .fillColor('#ffffff')
        .text(await this.i18n.translate('export.pdf.title', { lang }), 50, 58);

      doc
        .fontSize(11)
        .font('Helvetica')
        .fillColor('#e9d5ff')
        .text(
          await this.i18n.translate('export.pdf.subtitle', { lang }),
          50,
          90,
        );

      doc.y = 135;
    } catch (error) {
      console.error('Error drawing header:', error);
    }
  }

  private drawPeriodInfo(
    doc: typeof PDFDocument,
    filterRange: StatisticsRangeFilter,
    walletTitle: string,
    lang: string,
  ) {
    if (!doc || !filterRange) return;

    try {
      const periodText = this.buildPeriodText(filterRange, lang);

      doc
        .fontSize(11)
        .font('Helvetica')
        .fillColor(COLORS.textGray)
        .text(periodText, 50, doc.y, { align: 'left' });

      doc.moveDown(0.3);

      const walletLabel = this.tr('export.csv.wallet', lang);
      const generatedLabel = this.tr('export.pdf.generatedOn', lang);
      const generatedStr = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const metaText = walletTitle
        ? `${walletLabel}: ${walletTitle}    •    ${generatedLabel}: ${generatedStr}`
        : `${generatedLabel}: ${generatedStr}`;

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor(COLORS.textLightGray)
        .text(metaText, 50, doc.y, { align: 'left' });

      doc.moveDown(1);
    } catch (error) {
      console.error('Error drawing period info:', error);
    }
  }

  private drawSummaryCards(
    doc: typeof PDFDocument,
    overview: ExpensesStatisticsOverview,
    user: User,
    lang: string,
  ) {
    if (!doc || !overview || !user) return;

    try {
      const cardWidth = 155;
      const cardHeight = 90;
      const gap = 15;
      const startX = 50;
      const startY = doc.y;

      const expensesAmount = overview.rangeTotalExpensesAmount || 0;
      const incomesAmount = overview.rangeTotalIncomesAmount || 0;
      const netBalance = incomesAmount - expensesAmount;
      const currencySymbol = user.currency?.symbol || '$';

      const cards = [
        {
          label: this.tr('export.pdf.totalExpenses', lang),
          value: expensesAmount,
          color: COLORS.expense,
          bgColor: COLORS.expenseBg,
          icon: '↓',
        },
        {
          label: this.tr('export.pdf.totalIncome', lang),
          value: incomesAmount,
          color: COLORS.income,
          bgColor: COLORS.incomeBg,
          icon: '↑',
        },
        {
          label: this.tr('export.pdf.netBalance', lang),
          value: netBalance,
          color: netBalance >= 0 ? COLORS.income : COLORS.expense,
          bgColor: netBalance >= 0 ? COLORS.incomeBg : COLORS.expenseBg,
          icon: '=',
        },
      ];

      cards.forEach((card, index) => {
        const x = startX + (cardWidth + gap) * index;

        doc.save();
        doc
          .roundedRect(x, startY, cardWidth, cardHeight, 8)
          .fillAndStroke(card.bgColor, '#f3f4f6');
        doc.restore();

        doc
          .fontSize(24)
          .font('Helvetica-Bold')
          .fillColor(card.color)
          .text(card.icon, x + 15, startY + 15, { width: 30, align: 'center' });

        doc
          .fontSize(10)
          .font('Helvetica')
          .fillColor(COLORS.textGray)
          .text(card.label, x + 15, startY + 50, { width: cardWidth - 30 });

        doc
          .fontSize(16)
          .font('Helvetica-Bold')
          .fillColor(COLORS.textDark)
          .text(
            `${currencySymbol} ${card.value.toFixed(2)}`,
            x + 15,
            startY + 65,
            {
              width: cardWidth - 30,
            },
          );
      });

      // Grid cells are drawn at explicit x offsets, which leaves doc.x
      // parked wherever the last cell landed; reset it so any later call
      // that positions text via the cursor (no explicit x) isn't thrown off.
      doc.x = startX;
      doc.y = startY + cardHeight + 10;
    } catch (error) {
      console.error('Error drawing summary cards:', error);
    }
  }

  private drawKeyMetrics(
    doc: typeof PDFDocument,
    overview: ExpensesStatisticsOverview,
    user: User,
    lang: string,
  ) {
    if (!doc || !overview || !user) return;

    try {
      const expenses = (overview.expenses || []).filter(
        (e) => e && !e.isIncome,
      );
      const expensesAmount = overview.rangeTotalExpensesAmount || 0;
      const incomesAmount = overview.rangeTotalIncomesAmount || 0;
      const avgExpense =
        expenses.length > 0 ? expensesAmount / expenses.length : 0;
      const maxExpense =
        expenses.length > 0
          ? Math.max(...expenses.map((e) => Number(e?.amount || 0)))
          : 0;
      const transactionCount = overview.expenses?.length || 0;
      const savingsRate =
        incomesAmount > 0
          ? ((incomesAmount - expensesAmount) / incomesAmount) * 100
          : 0;
      const currencySymbol = user.currency?.symbol || '$';

      const metrics = [
        {
          label: this.tr('export.pdf.averageExpense', lang),
          value: `${currencySymbol} ${avgExpense.toFixed(2)}`,
        },
        {
          label: this.tr('export.pdf.highestExpense', lang),
          value: `${currencySymbol} ${maxExpense.toFixed(2)}`,
        },
        {
          label: this.tr('export.pdf.totalTransactions', lang),
          value: `${transactionCount}`,
        },
        {
          label: this.tr('export.pdf.savingsRate', lang),
          value: `${savingsRate.toFixed(1)}%`,
        },
      ];

      const metricsPerRow = 2;
      const metricWidth = 240;
      const metricHeight = 40;
      const startX = 50;
      const currentY = doc.y;

      metrics.forEach((metric, index) => {
        const col = index % metricsPerRow;
        const row = Math.floor(index / metricsPerRow);
        const x = startX + col * (metricWidth + 15);
        const y = currentY + row * (metricHeight + 10);

        doc.save();
        doc
          .roundedRect(x, y, metricWidth, metricHeight, 6)
          .fillAndStroke(COLORS.bgLight, COLORS.borderGray);
        doc.restore();

        doc
          .fontSize(9)
          .font('Helvetica')
          .fillColor(COLORS.textGray)
          .text(metric.label, x + 12, y + 12, { width: metricWidth - 24 });

        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .fillColor(COLORS.textDark)
          .text(metric.value, x + 12, y + 26, { width: metricWidth - 24 });
      });

      // See the matching comment in drawSummaryCards: grid cells leave
      // doc.x parked at the last cell's x, which previously made the next
      // section's title (drawn without an explicit x) render shifted far
      // to the right — most visibly once a 4th metric pushed the last cell
      // into the right column.
      doc.x = startX;
      doc.y =
        currentY +
        Math.ceil(metrics.length / metricsPerRow) * (metricHeight + 10);
    } catch (error) {
      console.error('Error drawing key metrics:', error);
    }
  }

  /** Downloads a rendered chart image, failing on a non-2xx answer or after 10s. */
  private async fetchChartImage(url: string): Promise<Buffer> {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      throw new Error(`Chart request failed with status ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  private generateModernBarChart(
    stats: ExpensesStatistics,
    user: User,
    lang: string,
  ): string {
    if (!stats || !user) {
      throw new Error('Invalid parameters for bar chart generation');
    }

    const rangePeriods = stats.rangePeriods || [];
    const expensesAmounts = stats.rangeExpensesTotalAmounts || [];
    const incomesAmounts = stats.rangeExpensesTotalIncomes || [];
    const currencySymbol = user.currency?.symbol || '$';

    const config = {
      type: 'bar',
      data: {
        labels: rangePeriods,
        datasets: [
          {
            label: this.tr('export.pdf.expenses', lang),
            data: expensesAmounts,
            backgroundColor: '#dc2626',
            borderColor: '#b91c1c',
            borderWidth: 0,
            borderRadius: 8,
            barThickness: 24,
          },
          {
            label: this.tr('export.pdf.income', lang),
            data: incomesAmounts,
            backgroundColor: '#059669',
            borderColor: '#047857',
            borderWidth: 0,
            borderRadius: 8,
            barThickness: 24,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        layout: {
          padding: { top: 25, bottom: 25, left: 15, right: 15 },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(229, 231, 235, 0.6)',
              drawBorder: false,
              lineWidth: 1,
            },
            ticks: {
              font: { size: 11, family: 'Helvetica', weight: '600' },
              color: '#6b7280',
              padding: 8,
              callback: (value: any) => {
                const val = Number(value);
                if (val >= 1000) {
                  return `${currencySymbol}${(val / 1000).toFixed(1)}k`;
                }
                return `${currencySymbol}${val}`;
              },
            },
          },
          x: {
            grid: {
              display: false,
            },
            ticks: {
              font: { size: 11, family: 'Helvetica', weight: '600' },
              color: '#374151',
              maxRotation: 45,
              minRotation: 0,
              padding: 6,
            },
          },
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              font: { size: 12, family: 'Helvetica', weight: '700' },
              color: '#111827',
              usePointStyle: true,
              padding: 15,
              boxWidth: 10,
              boxHeight: 10,
            },
          },
          tooltip: {
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            titleFont: { size: 12, family: 'Helvetica', weight: 'bold' },
            bodyFont: { size: 11, family: 'Helvetica' },
            padding: 12,
            cornerRadius: 6,
            callbacks: {
              label: (context: {
                dataset: { label?: string };
                parsed: { y: number };
              }) => {
                const label = context.dataset.label || '';
                const value = context.parsed.y;
                const icon = label === 'Expenses' ? '↓' : '↑';
                return ` ${icon} ${label}: ${currencySymbol}${value.toFixed(2)}`;
              },
            },
          },
        },
      },
    };

    return `https://quickchart.io/chart?bkg=white&w=600&h=320&c=${encodeURIComponent(JSON.stringify(config))}`;
  }

  private generateModernPieChart(
    categories: Array<
      ExpenseCategoryStatistics & { translatedDescription?: string }
    >,
    user: User,
  ): string {
    if (!categories || categories.length === 0 || !user) {
      throw new Error('Invalid parameters for pie chart generation');
    }

    const totalAmount = categories.reduce(
      (sum, cat) => sum + (cat?.totalAmount || 0),
      0,
    );
    const currencySymbol = user.currency?.symbol || '$';

    const config = {
      type: 'doughnut',
      data: {
        labels: categories.map(
          (cat) => cat?.translatedDescription || cat?.description || 'Unknown',
        ),
        datasets: [
          {
            data: categories.map((cat) => cat?.totalAmount || 0),
            backgroundColor: categories.map((cat) =>
              this.rgbaToHex(cat?.color || '#8b5cf6'),
            ),
            borderColor: '#ffffff',
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '60%',
        layout: {
          padding: 25,
        },
        plugins: {
          legend: {
            display: true,
            position: 'right',
            labels: {
              font: { size: 11, family: 'Helvetica', weight: '600' },
              color: '#374151',
              padding: 15,
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 10,
              boxHeight: 10,
              generateLabels: (chart: {
                data: {
                  labels: string[];
                  datasets: { data: number[]; backgroundColor: string[] }[];
                };
              }) => {
                const data = chart.data;
                if (data.labels.length && data.datasets.length) {
                  return data.labels.map((label: string, i: number) => {
                    const value = data.datasets[0].data[i];
                    const percentage =
                      totalAmount > 0
                        ? Math.round((value / totalAmount) * 100)
                        : 0;
                    return {
                      text: `${label} • ${percentage}%`,
                      fillStyle: data.datasets[0].backgroundColor[i],
                      hidden: false,
                      index: i,
                    };
                  });
                }
                return [];
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            titleFont: { size: 12, family: 'Helvetica', weight: 'bold' },
            bodyFont: { size: 11, family: 'Helvetica' },
            padding: 12,
            cornerRadius: 6,
            callbacks: {
              label: (context: { parsed: number }) => {
                const value = context.parsed;
                const percentage =
                  totalAmount > 0 ? Math.round((value / totalAmount) * 100) : 0;
                return ` ${currencySymbol} ${value.toFixed(2)} (${percentage}%)`;
              },
            },
          },
          datalabels: {
            display: false,
          },
        },
      },
      plugins: [
        {
          id: 'centerText',
          beforeDraw: (chart: {
            ctx: {
              save(): void;
              restore(): void;
              fillText(text: string, x: number, y: number): void;
              font: string;
              fillStyle: string;
              textAlign: string;
              textBaseline: string;
            };
            chartArea: { width: number; height: number };
          }) => {
            const {
              ctx,
              chartArea: { width, height },
            } = chart;
            ctx.save();

            ctx.font = 'bold 22px Helvetica';
            ctx.fillStyle = '#111827';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const centerText = `${totalAmount.toFixed(0)} ${currencySymbol}`;
            ctx.fillText(centerText, width / 2, height / 2 - 5);

            ctx.font = '12px Helvetica';
            ctx.fillStyle = '#6b7280';
            ctx.fillText('Total', width / 2, height / 2 + 15);

            ctx.restore();
          },
        },
      ],
    };

    return `https://quickchart.io/chart?bkg=white&w=520&h=340&c=${encodeURIComponent(JSON.stringify(config))}`;
  }

  private drawModernCategoryBar(
    doc: typeof PDFDocument,
    category: ExpenseCategoryStatistics & { translatedDescription?: string },
    percentage: number,
    user: User,
    index: number,
  ) {
    if (!doc || !category || !user) return;

    try {
      const x = 50;
      const barWidth = 405;
      const barHeight = 22;
      const rowHeight = 46;

      if (doc.y + rowHeight + 5 > doc.page.height - 50) {
        doc.addPage();
        doc.y = 50;
      }

      const currentY = doc.y;

      if (index % 2 === 0) {
        doc.save();
        doc
          .rect(x - 10, currentY - 5, barWidth + 110, rowHeight)
          .fillColor('#f9fafb')
          .fill();
        doc.restore();
      }

      const description =
        category.translatedDescription || category.description || 'Unknown';
      const amount = category.totalAmount || 0;
      const currencySymbol = user.currency?.symbol || '$';

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#111827')
        .text(description, x, currentY, {
          width: 200,
          continued: false,
          lineBreak: false,
        });

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text(`${currencySymbol} ${amount.toFixed(2)}`, x + 310, currentY, {
          width: 95,
          align: 'right',
          lineBreak: false,
        });

      doc.save();
      doc.roundedRect(x, currentY + 20, barWidth, barHeight, 11);
      doc.fillColor('#e5e7eb');
      doc.fill();
      doc.restore();

      const fillColor = this.rgbaToHex(category.color || '#8b5cf6');
      const filledWidth = Math.max((barWidth * percentage) / 100, 12);

      if (filledWidth > 0) {
        doc.save();
        doc.roundedRect(x, currentY + 20, filledWidth, barHeight, 11);
        doc.fillColor(fillColor);
        doc.fill();
        doc.restore();
      }

      const badgeX = x + filledWidth + 10;
      const badgeY = currentY + 23;
      const badgeWidth = 45;
      const badgeHeight = 16;

      doc.save();
      doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 8);
      doc.fillColor('#ffffff');
      doc.fill();
      doc.lineWidth(1);
      doc.strokeColor(fillColor);
      doc.stroke();
      doc.restore();

      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor(fillColor)
        .text(`${percentage}%`, badgeX, badgeY + 3, {
          width: badgeWidth,
          align: 'center',
          lineBreak: false,
        });

      // Badge/text draws leave doc.x parked at the badge's position; reset
      // it so a later section title drawn without an explicit x isn't
      // thrown off (see the matching comment in drawSummaryCards).
      doc.x = x;
      doc.y = currentY + rowHeight;
    } catch (error) {
      console.error('Error drawing category bar:', error);
    }
  }

  private rgbaToHex(rgba: string): string {
    if (!rgba || typeof rgba !== 'string') {
      return '#8b5cf6';
    }

    try {
      const match = rgba.match(
        /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)/,
      );
      if (!match) return '#8b5cf6';

      const r = parseInt(match[1], 10);
      const g = parseInt(match[2], 10);
      const b = parseInt(match[3], 10);

      if (isNaN(r) || isNaN(g) || isNaN(b)) return '#8b5cf6';

      return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    } catch (error) {
      console.error('Error converting rgba to hex:', error);
      return '#8b5cf6';
    }
  }
}
