/**
 * ProductBoard API Client
 */
import { Feature, Product, Component, Note, User, CurrentUser, SearchResult, CreateFeatureParams, UpdateFeatureParams, ListFeaturesParams, ListProductsParams, CreateNoteParams, ListNotesParams, ListUsersParams, SearchParams, PluginConfig, ProductHierarchy } from './types.js';
export declare class ProductBoardClient {
    private client;
    private cache;
    private rateLimiter;
    private baseUrl;
    constructor(config: PluginConfig);
    private setupInterceptors;
    /**
     * Execute a request with retry logic and rate limiting
     */
    private request;
    private sleep;
    /**
     * Paginate through all results
     */
    private paginate;
    createFeature(params: CreateFeatureParams): Promise<Feature>;
    listFeatures(params?: ListFeaturesParams): Promise<Feature[]>;
    getFeature(id: string): Promise<Feature>;
    updateFeature(id: string, params: UpdateFeatureParams): Promise<Feature>;
    deleteFeature(id: string): Promise<void>;
    searchFeatures(query: string, limit?: number): Promise<Feature[]>;
    listProducts(params?: ListProductsParams): Promise<Product[]>;
    getProduct(id: string): Promise<Product>;
    listComponents(params?: {
        productId?: string;
        limit?: number;
    }): Promise<Component[]>;
    getProductHierarchy(): Promise<ProductHierarchy>;
    createNote(params: CreateNoteParams): Promise<Note>;
    listNotes(params?: ListNotesParams): Promise<Note[]>;
    getNote(id: string): Promise<Note>;
    attachNoteToFeature(noteId: string, featureId: string): Promise<void>;
    getCurrentUser(): Promise<CurrentUser>;
    listUsers(params?: ListUsersParams): Promise<User[]>;
    search(params: SearchParams): Promise<SearchResult[]>;
    /**
     * Validate the API token by making a test request
     */
    validateToken(): Promise<boolean>;
    /**
     * Clear all cached data
     */
    clearCache(): void;
    /**
     * Get cache statistics
     */
    getCacheStats(): {
        size: number;
        max: number;
    };
    /**
     * Get rate limiter statistics
     */
    getRateLimiterStats(): {
        tokens: number;
        maxTokens: number;
        waitTime: number;
    };
}
