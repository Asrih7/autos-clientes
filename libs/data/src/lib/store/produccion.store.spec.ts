import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ViewSelectedType } from '../models/primas-y-coberturas.model';
import { EmisionContratarStore } from './emision-contratar.store';
import { GuardarProyectoStore } from './guardar-proyecto.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { ProduccionStore } from './produccion.store';
import { SolicitarDerogacionStore } from './solicitar-derogacion.store';

describe('ProduccionStore', () => {
	const resumenComplete = signal(false);
	const guardarComplete = signal(false);
	const derogacionComplete = signal(false);
	const primasState = signal({ viewSelected: 'RESUMEN' as ViewSelectedType | null });
	let store: ProduccionStore;

	beforeEach(() => {
		resumenComplete.set(false);
		guardarComplete.set(false);
		derogacionComplete.set(false);
		primasState.set({ viewSelected: 'RESUMEN' });

		TestBed.configureTestingModule({
			providers: [
				ProduccionStore,
				{ provide: EmisionContratarStore, useValue: { isComplete: resumenComplete } },
				{ provide: GuardarProyectoStore, useValue: { isComplete: guardarComplete } },
				{ provide: SolicitarDerogacionStore, useValue: { isComplete: derogacionComplete } },
				{ provide: PrimasYCoberturasStore, useValue: { state: primasState } }
			]
		});

		store = TestBed.inject(ProduccionStore);
	});

	it('updates production metadata', () => {
		store.updateData({ isSubmitting: true });

		expect(store.state().isSubmitting).toBe(true);
	});

	it('delegates completion to the active flow', () => {
		resumenComplete.set(true);
		expect(store.isComplete()).toBe(true);

		primasState.set({ viewSelected: 'GUARDAR_PROYECTO' });
		expect(store.isComplete()).toBe(false);

		guardarComplete.set(true);
		expect(store.isComplete()).toBe(true);

		primasState.set({ viewSelected: 'DEROGACIONES' });
		expect(store.isComplete()).toBe(false);

		derogacionComplete.set(true);
		expect(store.isComplete()).toBe(true);

		primasState.set({ viewSelected: null });
		expect(store.isComplete()).toBe(false);
	});

	it('resets production metadata', () => {
		store.updateData({ isSubmitting: true, errorMsg: 'Error' });

		store.clear();

		expect(store.state().isSubmitting).toBe(false);
		expect(store.state().errorMsg).toBeNull();
	});
});
