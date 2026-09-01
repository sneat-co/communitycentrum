import { TestBed } from '@angular/core/testing';
import { SneatApiService } from '@sneat/api';
import { of } from 'rxjs';
import { RoomAssetsService } from './room-assets.service';

describe('RoomAssetsService', () => {
  it('requests GET assetus/assets?spaceID= and filters to dwelling assets', () => {
    const get = vi.fn().mockReturnValue(
      of({
        assets: [
          { id: 'a1', asset: { name: 'Main Hall', category: 'dwelling', type: 'warehouse' } },
          { id: 'a2', asset: { name: 'A Van', category: 'vehicle' } },
          { id: 'a3', asset: { category: 'dwelling' } }, // no name — falls back to id
        ],
      }),
    );
    TestBed.configureTestingModule({
      providers: [{ provide: SneatApiService, useValue: { get } }],
    });

    const service = TestBed.inject(RoomAssetsService);
    let result: unknown;
    service.listRooms('space-1').subscribe((rooms) => (result = rooms));

    expect(get).toHaveBeenCalledWith('assetus/assets?spaceID=space-1');
    expect(result).toEqual([
      { id: 'a1', name: 'Main Hall', category: 'dwelling', type: 'warehouse', description: undefined },
      { id: 'a3', name: 'a3', category: 'dwelling', type: undefined, description: undefined },
    ]);
  });

  it('returns an empty list when the space has no assets', () => {
    const get = vi.fn().mockReturnValue(of({}));
    TestBed.configureTestingModule({
      providers: [{ provide: SneatApiService, useValue: { get } }],
    });

    const service = TestBed.inject(RoomAssetsService);
    let result: unknown;
    service.listRooms('space-1').subscribe((rooms) => (result = rooms));

    expect(result).toEqual([]);
  });

  it('URL-encodes the spaceID', () => {
    const get = vi.fn().mockReturnValue(of({ assets: [] }));
    TestBed.configureTestingModule({
      providers: [{ provide: SneatApiService, useValue: { get } }],
    });

    TestBed.inject(RoomAssetsService).listRooms('a b/c').subscribe();

    expect(get).toHaveBeenCalledWith('assetus/assets?spaceID=a%20b%2Fc');
  });
});
