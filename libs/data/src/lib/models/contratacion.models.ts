export interface contractInsuranceGlassSummary {
  id: string;
  title: string;
  policyNumber: string;

  customer: {
    fullName: string;
    segmentation: string;
  };

  coverage: {
    startDate: string;
    endDate: string;
  };

  annualPremium: number;
  currency: string;

  documents: {
    policyUrl?: string;
  };
}

export interface ContractInsuranceTaskSummary {
    id: string;
}

export interface ContractInsuranceCrossSellingSummary {
    id: string;
}

export interface ContractInsuranceSummary {
    contractInsuranceGlass: contractInsuranceGlassSummary;
    constractInsuranceTask: ContractInsuranceTaskSummary;
    contractInsuranceCrossSelling: ContractInsuranceCrossSellingSummary;
}
