import {
  ChangeDetectionStrategy,
  Component,
  inject
} from '@angular/core';

import {
  AsyncPipe,
  CurrencyPipe
} from '@angular/common';

import { Observable } from 'rxjs';

import { BalHeading,
		BalCardContent,
		BalIcon,
		BalTag,
		BalButton,
		BalCard, } from '@baloise/ds-angular';

import { ContractedInsuranceMockService } from './summary.mock';
import { contractInsuranceGlassSummary } from '@mnv-autos/data';
import { balBrandIconWarrantyGreen } from '@baloise/ds-brand-icons'
import { balIconDownload } from '@baloise/ds-icons'
import { HttpClient } from '@angular/common/http';
import { StreamIO } from '@mnv-autos/core';

@Component({
  selector: 'lib-contratacion-resumen',

  standalone: true,

  imports: [
    AsyncPipe,
    CurrencyPipe,
    BalHeading,
			BalCardContent,
			BalIcon,
			BalTag,
			BalButton,
			BalCard,
  ],

  templateUrl: './contratacion.resumen.component.html',
  styleUrl: './contratacion.resumen.component.scss',

  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContratacionResumenComponent {

	protected iconShield = balBrandIconWarrantyGreen;
	protected iconDownload = balIconDownload;
  private readonly insuranceService =
    inject(ContractedInsuranceMockService);

  private readonly http = inject(HttpClient);

  readonly insurance$: Observable<contractInsuranceGlassSummary> =
    this.insuranceService.getContractedInsurance();

  downloadPolicy(): void {

    const pdfUrl =
      'https://file-examples.com/wp-content/storage/2017/10/file-sample_150kB.pdf';

    this.http
      .get(pdfUrl, {
        responseType: 'blob'
      })
      .subscribe({
        next: blob => {
          StreamIO.downloadPdf(
            blob,
            'poliza-terceros-lunas.pdf'
          );
        },

        error: error => {
          console.error(
            'Error downloading policy',
            error
          );
        }
      });
  }
}