import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { Observable, map } from 'rxjs';

// Rooms are read directly off the platform HTTP API rather than through
// `@sneat/extension-assetus*`: those Angular packages are pinned to a broken
// ng21-era peer line (every `@angular/*` peer violated, latent NG0201) and are
// deliberately NOT wired into this app tonight (see the repo's known gaps /
// Stream C spec). So this is a small, self-contained mirror of only the
// fields `GET /v0/assetus/assets` returns that Rooms actually needs — not the
// full Assetus asset contract.

/** Assetus category value for a room-shaped asset (`const4assetus.CategoryDwelling`). */
export const ROOM_ASSET_CATEGORY = 'dwelling';

/** The fields Rooms reads off a real Assetus asset. */
export interface IRoomAsset {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  /** The Assetus `dwelling` subtype (e.g. `warehouse`, `office`), if set. */
  readonly type?: string;
  readonly description?: string;
}

interface IAssetusAssetListItemAsset {
  readonly name?: string;
  readonly category?: string;
  readonly type?: string;
  readonly description?: string;
}

interface IAssetusAssetListItem {
  readonly id: string;
  readonly asset?: IAssetusAssetListItemAsset | null;
}

interface IAssetusListAssetsResponse {
  readonly assets?: readonly IAssetusAssetListItem[];
}

/**
 * Reads a centre's rooms straight from Assetus over the platform HTTP API —
 * `GET /v0/assetus/assets?spaceID=` (mounted in prod via `assetusext.Extension()`
 * in sneat-go, auth-required + membership-enforced). There is no server-side
 * category filter, so `dwelling` assets are selected client-side. Read-only:
 * no create/update/delete — that ships with the venue-asset work
 * (spec/plans/venue-booking-journey.md Tasks 4-6).
 */
@Injectable({ providedIn: 'root' })
export class RoomAssetsService {
  private readonly api = inject(SneatApiService);

  /** Lists the centre's rooms — its `dwelling`-category Assetus assets. */
  listRooms(spaceID: string): Observable<IRoomAsset[]> {
    return this.api
      .get<IAssetusListAssetsResponse>(
        `assetus/assets?spaceID=${encodeURIComponent(spaceID)}`,
      )
      .pipe(
        map((response) =>
          (response.assets ?? [])
            .filter((item) => item.asset?.category === ROOM_ASSET_CATEGORY)
            .map((item) => roomAssetFromListItem(item)),
        ),
      );
  }
}

function roomAssetFromListItem(item: IAssetusAssetListItem): IRoomAsset {
  return {
    id: item.id,
    name: item.asset?.name || item.id,
    category: item.asset?.category || ROOM_ASSET_CATEGORY,
    type: item.asset?.type,
    description: item.asset?.description,
  };
}
