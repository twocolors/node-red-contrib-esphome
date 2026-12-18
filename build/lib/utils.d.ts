export declare const Status: {
    [key: string]: any;
};
export declare const LogLevel: {
    [key: number]: string;
};
export declare function roundToX(num: number, X: number): number;
export declare function fnv1Hash(str: string): number;
export declare function legacyEntityKey(entity: any): number;
export interface ResolvedEntity {
    entity: any;
    migrated: boolean;
    ambiguous: boolean;
}
export declare function resolveEntity(entities: any[], configuredKey: any): ResolvedEntity;
