/**
 * ****************************************************
 * THIS FILE IS AUTO-GENERATED AT DEVELOPMENT TIME.
 *
 * DO NOT EDIT DIRECTLY OR COMMIT IT TO SOURCE CONTROL.
 * ****************************************************
 */
import { Query } from "attio/client";

type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };

type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
};

declare module "./get-deal-company.graphql" {
  export type GetDealCompanyQueryVariables = Exact<{
    recordId: Scalars["String"]["input"];
  }>;

  export type GetDealCompanyQuery = {
    deal: {
      associated_company: {
        name: string | null;
        domains: Array<string>;
      } | null;
    } | null;
  };

  const value: Query<GetDealCompanyQueryVariables, GetDealCompanyQuery>;
  export default value;
}
