import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { contractInsuranceGlassSummary } from '@mnv-autos/data';

@Injectable({
  providedIn: 'root'
})
export class ContractedInsuranceMockService {

  private readonly mock: contractInsuranceGlassSummary = {
    id: 'insurance-001',

    title: 'Póliza terceros + lunas',

    policyNumber: 'POL-2024-087432',

    customer: {
      fullName: 'Ana Torres Fernandez',
      segmentation: 'Platino'
    },

    coverage: {
      startDate: '10/09/2026',
      endDate: '10/09/2027'
    },

    annualPremium: 743.94,
    currency: 'EUR',

    documents: {
      policyUrl: '/assets/mock/poliza-terceros-lunas.pdf'
    }
  };

  getContractedInsurance(): Observable<contractInsuranceGlassSummary> {
    return of(this.mock);
  }
}