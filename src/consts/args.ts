import { ProtocolType } from '@humanode-hyperlane/utils';

export enum WARP_QUERY_PARAMS {
  ORIGIN = 'origin',
  DESTINATION = 'destination',
  ORIGIN_ROUTER = 'originRouter',
  DESTINATION_ROUTER = 'destinationRouter',
}

export const ADD_ASSET_SUPPORTED_PROTOCOLS: ProtocolType[] = [ProtocolType.Ethereum];
