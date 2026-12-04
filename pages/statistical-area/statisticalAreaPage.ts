import { expect, type Locator } from '@playwright/test';
import { BasePage, escapeRegExp } from '../shared/basePage';

export type MapLabel = { code: string; x: number; y: number };

/**
 * Select a statistical area on the map.
 * Use map controls or choose the alternative area-selection route.
 *
 * @author Randhir Patel
 * @since 2026-09-30
 */
export class StatisticalAreaPage extends BasePage {
  public readonly pageHeading = (): Locator =>
    this.page.getByRole('heading', {
      name: new RegExp(
        `${escapeRegExp(this.t('statisticalArea.headingBase'))}( ${escapeRegExp(this.t('statisticalArea.headingUsing'))} .+)?\\?`
      )
    });

  // With gears selected the heading names the gear in lower case; name matching is case-insensitive
  public readonly pageHeadingForGear = (gearName?: string): Locator =>
    this.page.getByRole('heading', {
      level: 1,
      name: gearName
        ? this.t('statisticalArea.headingForGear', { gearName })
        : new RegExp(
            `${escapeRegExp(this.t('statisticalArea.headingBase'))} ${escapeRegExp(this.t('statisticalArea.headingUsing'))} `
          )
    });

  public readonly mapCanvas = (): Locator => this.page.locator('.app-offline-map__canvas');

  public readonly mapRegion = (): Locator => this.page.locator('[data-statistical-area-map]');

  public readonly mapError = (): Locator => this.page.locator('[data-statistical-area-map-error]');

  public readonly retryButton = (): Locator => this.page.getByRole('button', { name: this.t('statisticalArea.retry') });

  public readonly otherButton = (): Locator => this.page.getByRole('button', { name: this.t('statisticalArea.other') });

  public readonly zoomInButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('statisticalArea.zoomIn') });

  public readonly zoomOutButton = (): Locator =>
    this.page.getByRole('button', { name: this.t('statisticalArea.zoomOut') });

  public readonly selectedAreaInput = (): Locator => this.page.locator('input[name="statisticalArea"]');

  async clickOther() {
    await this.otherButton().click();
  }

  // To select an area on the canvas map, you usually have to click at specific coordinates
  async clickMapAt(x: number, y: number) {
    await this.mapCanvas().click({ position: { x, y } });
  }

  // Records the codes and positions the map draws on its canvas so tests can read and click sub-rectangles
  async installCanvasProbe(): Promise<void> {
    await this.page.addInitScript(() => {
      type ProbeState = { labels: MapLabel[]; gridCount: number; selectedGridCount: number };
      type ProbedCanvas = HTMLCanvasElement & { __playwrightMapProbe?: ProbeState };
      const getProbe = (canvas: HTMLCanvasElement): ProbeState => {
        const probed = canvas as ProbedCanvas;
        if (!probed.__playwrightMapProbe) {
          probed.__playwrightMapProbe = { labels: [], gridCount: 0, selectedGridCount: 0 };
        }
        return probed.__playwrightMapProbe;
      };

      const clearRect = CanvasRenderingContext2D.prototype.clearRect;
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      const stroke = CanvasRenderingContext2D.prototype.stroke;

      CanvasRenderingContext2D.prototype.clearRect = function (x, y, width, height) {
        (this.canvas as ProbedCanvas).__playwrightMapProbe = { labels: [], gridCount: 0, selectedGridCount: 0 };
        return clearRect.call(this, x, y, width, height);
      };

      CanvasRenderingContext2D.prototype.stroke = function () {
        const strokeColor = String(this.strokeStyle).toLowerCase();
        if (strokeColor === '#0b6b3a' || strokeColor === '#e8a63a') {
          const probe = getProbe(this.canvas);
          probe.gridCount += 1;
          if (strokeColor === '#e8a63a' || this.lineWidth > 1) {
            probe.selectedGridCount += 1;
          }
        }
        return Reflect.apply(stroke, this, []);
      };

      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
        const label = String(text);
        if (/^\d{2}[A-Z]\d{2}$/i.test(label)) {
          getProbe(this.canvas).labels.push({ code: label, x, y });
        }
        return maxWidth === undefined ? fillText.call(this, text, x, y) : fillText.call(this, text, x, y, maxWidth);
      };
    });
  }

  async readMapLabels(): Promise<MapLabel[]> {
    return this.mapCanvas().evaluate((canvas) => {
      const probe = (canvas as HTMLCanvasElement & { __playwrightMapProbe?: { labels: MapLabel[] } })
        .__playwrightMapProbe;
      return probe ? [...probe.labels] : [];
    });
  }

  async filterClickableLabels(labels: MapLabel[]): Promise<MapLabel[]> {
    return this.mapCanvas().evaluate((canvas, candidateLabels) => {
      const ratio = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      return candidateLabels.filter((label) => {
        const clientX = rect.left + (label.x - 4) / ratio;
        const clientY = rect.top + (label.y + 4) / ratio;
        return document.elementFromPoint(clientX, clientY) === canvas;
      });
    }, labels);
  }

  async readMapSubrectangleCount(): Promise<number> {
    return this.mapCanvas().evaluate(
      (canvas) =>
        (canvas as HTMLCanvasElement & { __playwrightMapProbe?: { gridCount: number } }).__playwrightMapProbe
          ?.gridCount ?? 0
    );
  }

  async readSelectedGridCount(): Promise<number> {
    return this.mapCanvas().evaluate(
      (canvas) =>
        (canvas as HTMLCanvasElement & { __playwrightMapProbe?: { selectedGridCount: number } }).__playwrightMapProbe
          ?.selectedGridCount ?? 0
    );
  }

  async clickMapLabel(label: MapLabel): Promise<void> {
    const pixelRatio = await this.page.evaluate(() => window.devicePixelRatio || 1);
    await this.clickMapAt((label.x - 4) / pixelRatio, (label.y + 4) / pixelRatio);
  }

  // Needs installCanvasProbe before the page loads; clicks a sub-rectangle near the middle and returns its code
  async selectMiddleMapArea(): Promise<string> {
    await expect(this.mapCanvas(), 'Map canvas to be visible').toBeVisible();
    let labels: MapLabel[] = [];
    await expect
      .poll(
        async () => {
          labels = await this.readMapLabels();
          return labels.length;
        },
        { timeout: 15_000 }
      )
      .toBeGreaterThan(0);

    const clickable = await this.filterClickableLabels(labels);
    const candidates = clickable.length > 0 ? clickable : labels;
    const label = candidates[Math.floor(candidates.length / 2)];
    if (!label) {
      throw new Error('No map labels available to select');
    }
    await this.clickMapLabel(label);
    return label.code;
  }

  async canvasFingerprint(): Promise<string> {
    return this.mapCanvas().evaluate((element) => {
      const canvas = element as HTMLCanvasElement;
      const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
      if (!pixels) {
        throw new Error('The map canvas could not be read');
      }

      let hash = 2166136261;
      for (let index = 0; index < pixels.length; index += 8) {
        hash = Math.imul(hash ^ pixels[index]!, 16777619);
      }
      return `${canvas.width}x${canvas.height}:${hash >>> 0}`;
    });
  }

  async dragMap(offsetX: number, offsetY: number): Promise<void> {
    await this.mapCanvas().scrollIntoViewIfNeeded();
    const bounds = await this.mapCanvas().boundingBox();
    if (!bounds) {
      throw new Error('The statistical area map canvas has no visible bounds');
    }

    const startX = bounds.x + bounds.width / 2;
    const startY = bounds.y + bounds.height / 2;
    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    await this.page.mouse.move(startX + offsetX, startY + offsetY, { steps: 5 });
    await this.page.mouse.up();
  }
}
