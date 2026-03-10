/**
 * ProductBoard Feature Management Tools
 */
import { toolResult, } from '../client/types.js';
import { cleanText } from '../utils/sanitize.js';
export function createFeatureTools(client) {
    return [
        // pb_feature_create
        {
            name: 'pb_feature_create',
            description: 'Create a new feature in ProductBoard. Features represent product functionality, user stories, or items in your product backlog.',
            parameters: {
                type: 'object',
                properties: {
                    name: {
                        type: 'string',
                        description: 'Name of the feature (required)',
                    },
                    description: {
                        type: 'string',
                        description: 'Detailed description of the feature (supports HTML)',
                    },
                    status: {
                        type: 'string',
                        description: 'Feature status',
                        enum: ['new', 'in-progress', 'shipped', 'archived', 'postponed', 'candidate'],
                    },
                    productId: {
                        type: 'string',
                        description: 'ID of the parent product to assign this feature to',
                    },
                    componentId: {
                        type: 'string',
                        description: 'ID of the parent component to assign this feature to',
                    },
                    parentFeatureId: {
                        type: 'string',
                        description: 'ID of the parent feature (for sub-features)',
                    },
                    ownerEmail: {
                        type: 'string',
                        description: 'Email of the feature owner',
                    },
                    startDate: {
                        type: 'string',
                        description: 'Planned start date (ISO 8601 format)',
                    },
                    endDate: {
                        type: 'string',
                        description: 'Planned end date (ISO 8601 format)',
                    },
                },
                required: ['name'],
            },
            execute: async (params) => {
                const createParams = {
                    name: params.name,
                    description: params.description,
                    status: params.status,
                };
                // Build parent reference
                if (params.productId || params.componentId || params.parentFeatureId) {
                    createParams.parent = {};
                    if (params.productId)
                        createParams.parent.product = { id: params.productId };
                    if (params.componentId)
                        createParams.parent.component = { id: params.componentId };
                    if (params.parentFeatureId)
                        createParams.parent.feature = { id: params.parentFeatureId };
                }
                // Set owner
                if (params.ownerEmail) {
                    createParams.owner = { email: params.ownerEmail };
                }
                // Set timeframe
                if (params.startDate || params.endDate) {
                    createParams.timeframe = {
                        startDate: params.startDate,
                        endDate: params.endDate,
                    };
                }
                const feature = await client.createFeature(createParams);
                return toolResult({
                    success: true,
                    feature: {
                        id: feature.id,
                        name: feature.name,
                        status: feature.status,
                        url: feature.links?.html,
                    },
                });
            },
        },
        // pb_feature_list
        {
            name: 'pb_feature_list',
            description: 'List features in ProductBoard with optional filters. Returns features from your product backlog.',
            parameters: {
                type: 'object',
                properties: {
                    productId: {
                        type: 'string',
                        description: 'Filter by product ID',
                    },
                    componentId: {
                        type: 'string',
                        description: 'Filter by component ID',
                    },
                    status: {
                        type: 'string',
                        description: 'Filter by status',
                        enum: ['new', 'in-progress', 'shipped', 'archived', 'postponed', 'candidate'],
                    },
                    ownerId: {
                        type: 'string',
                        description: 'Filter by owner ID',
                    },
                    limit: {
                        type: 'number',
                        description: 'Maximum number of features to return (default: 50, max: 500)',
                        default: 50,
                    },
                },
            },
            execute: async (params) => {
                const listParams = {
                    productId: params.productId,
                    componentId: params.componentId,
                    status: params.status,
                    ownerId: params.ownerId,
                    limit: Math.min(params.limit || 50, 500),
                };
                const features = await client.listFeatures(listParams);
                const result = {
                    count: features.length,
                    features: features.map((f) => ({
                        id: f.id,
                        name: f.name,
                        status: f.status,
                        description: cleanText(f.description, 200),
                        owner: f.owner?.email,
                        url: f.links?.html,
                    })),
                };
                return toolResult(result);
            },
        },
        // pb_feature_get
        {
            name: 'pb_feature_get',
            description: 'Get detailed information about a specific feature by ID.',
            parameters: {
                type: 'object',
                properties: {
                    id: {
                        type: 'string',
                        description: 'Feature ID',
                    },
                },
                required: ['id'],
            },
            execute: async (params) => {
                const feature = await client.getFeature(params.id);
                return toolResult({
                    id: feature.id,
                    name: feature.name,
                    description: feature.description,
                    status: feature.status,
                    owner: feature.owner?.email,
                    parent: feature.parent,
                    timeframe: feature.timeframe,
                    createdAt: feature.createdAt,
                    updatedAt: feature.updatedAt,
                    url: feature.links?.html,
                });
            },
        },
        // pb_feature_update
        {
            name: 'pb_feature_update',
            description: 'Update an existing feature in ProductBoard. Only provided fields will be updated.',
            parameters: {
                type: 'object',
                properties: {
                    id: {
                        type: 'string',
                        description: 'Feature ID to update',
                    },
                    name: {
                        type: 'string',
                        description: 'New name for the feature',
                    },
                    description: {
                        type: 'string',
                        description: 'New description (supports HTML)',
                    },
                    status: {
                        type: 'string',
                        description: 'New status',
                        enum: ['new', 'in-progress', 'shipped', 'archived', 'postponed', 'candidate'],
                    },
                    productId: {
                        type: 'string',
                        description: 'Move to a different product',
                    },
                    componentId: {
                        type: 'string',
                        description: 'Move to a different component',
                    },
                    ownerEmail: {
                        type: 'string',
                        description: 'New owner email',
                    },
                    startDate: {
                        type: 'string',
                        description: 'New start date (ISO 8601)',
                    },
                    endDate: {
                        type: 'string',
                        description: 'New end date (ISO 8601)',
                    },
                },
                required: ['id'],
            },
            execute: async (params) => {
                const updateParams = {};
                if (params.name)
                    updateParams.name = params.name;
                if (params.description)
                    updateParams.description = params.description;
                if (params.status)
                    updateParams.status = params.status;
                if (params.productId || params.componentId) {
                    updateParams.parent = {};
                    if (params.productId)
                        updateParams.parent.product = { id: params.productId };
                    if (params.componentId)
                        updateParams.parent.component = { id: params.componentId };
                }
                if (params.ownerEmail) {
                    updateParams.owner = { email: params.ownerEmail };
                }
                if (params.startDate || params.endDate) {
                    updateParams.timeframe = {
                        startDate: params.startDate,
                        endDate: params.endDate,
                    };
                }
                const feature = await client.updateFeature(params.id, updateParams);
                return toolResult({
                    success: true,
                    feature: {
                        id: feature.id,
                        name: feature.name,
                        status: feature.status,
                        url: feature.links?.html,
                    },
                });
            },
        },
        // pb_feature_delete
        {
            name: 'pb_feature_delete',
            description: 'Archive/delete a feature from ProductBoard. This action can be undone in ProductBoard.',
            parameters: {
                type: 'object',
                properties: {
                    id: {
                        type: 'string',
                        description: 'Feature ID to delete',
                    },
                },
                required: ['id'],
            },
            execute: async (params) => {
                await client.deleteFeature(params.id);
                return toolResult({
                    success: true,
                    message: `Feature ${params.id} has been archived`,
                });
            },
        },
        // pb_feature_search
        {
            name: 'pb_feature_search',
            description: 'Search for features by name or description. Returns matching features ordered by relevance.',
            parameters: {
                type: 'object',
                properties: {
                    query: {
                        type: 'string',
                        description: 'Search query (searches name and description)',
                    },
                    limit: {
                        type: 'number',
                        description: 'Maximum results to return (default: 20)',
                        default: 20,
                    },
                },
                required: ['query'],
            },
            execute: async (params) => {
                const features = await client.searchFeatures(params.query, params.limit || 20);
                return toolResult({
                    count: features.length,
                    features: features.map((f) => ({
                        id: f.id,
                        name: f.name,
                        status: f.status,
                        description: cleanText(f.description, 200),
                        url: f.links?.html,
                    })),
                });
            },
        },
    ];
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZmVhdHVyZXMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvdG9vbHMvZmVhdHVyZXMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUE7O0dBRUc7QUFHSCxPQUFPLEVBTUwsVUFBVSxHQUNYLE1BQU0sb0JBQW9CLENBQUM7QUFDNUIsT0FBTyxFQUFFLFNBQVMsRUFBRSxNQUFNLHNCQUFzQixDQUFDO0FBRWpELE1BQU0sVUFBVSxrQkFBa0IsQ0FBQyxNQUEwQjtJQUMzRCxPQUFPO1FBQ0wsb0JBQW9CO1FBQ3BCO1lBQ0UsSUFBSSxFQUFFLG1CQUFtQjtZQUN6QixXQUFXLEVBQ1QsaUlBQWlJO1lBQ25JLFVBQVUsRUFBRTtnQkFDVixJQUFJLEVBQUUsUUFBUTtnQkFDZCxVQUFVLEVBQUU7b0JBQ1YsSUFBSSxFQUFFO3dCQUNKLElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSxnQ0FBZ0M7cUJBQzlDO29CQUNELFdBQVcsRUFBRTt3QkFDWCxJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUscURBQXFEO3FCQUNuRTtvQkFDRCxNQUFNLEVBQUU7d0JBQ04sSUFBSSxFQUFFLFFBQVE7d0JBQ2QsV0FBVyxFQUFFLGdCQUFnQjt3QkFDN0IsSUFBSSxFQUFFLENBQUMsS0FBSyxFQUFFLGFBQWEsRUFBRSxTQUFTLEVBQUUsVUFBVSxFQUFFLFdBQVcsRUFBRSxXQUFXLENBQUM7cUJBQzlFO29CQUNELFNBQVMsRUFBRTt3QkFDVCxJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUsb0RBQW9EO3FCQUNsRTtvQkFDRCxXQUFXLEVBQUU7d0JBQ1gsSUFBSSxFQUFFLFFBQVE7d0JBQ2QsV0FBVyxFQUFFLHNEQUFzRDtxQkFDcEU7b0JBQ0QsZUFBZSxFQUFFO3dCQUNmLElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSw2Q0FBNkM7cUJBQzNEO29CQUNELFVBQVUsRUFBRTt3QkFDVixJQUFJLEVBQUUsUUFBUTt3QkFDZCxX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QUFPLENBQUM7YUFDcEI7WUFDRCxPQUFPLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRSxFQUFFO2dCQUN4QixNQUFNLFFBQVEsR0FBRyxNQUFNLE1BQU0sQ0FBQyxjQUFjLENBQzFDLE1BQU0sQ0FBQyxLQUFlLEVBQ3RCLE1BQU0sQ0FBQyxLQUFlLElBQUksRUFBRSxDQUM3QixDQUFDO2dCQUNGLE9BQU8sVUFBVSxDQUFDO29CQUNoQixLQUFLLEVBQUUsUUFBUSxDQUFDLE1BQU07b0JBQ3RCLFFBQVEsRUFBRSxRQUFRLENBQUMsR0FBRyxDQUFDLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxDQUFDO3dCQUM3QixFQUFFLEVBQUUsQ0FBQyxDQUFDLEVBQUU7d0JBQ1IsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJO3dCQUNaLE1BQU0sRUFBRSxDQUFDLENBQUMsTUFBTTt3QkFDaEIsV0FBVyxFQUFFLFNBQVMsQ0FBQyxDQUFDLENBQUMsV0FBVyxFQUFFLEdBQUcsQ0FBQzt3QkFDMUMsR0FBRyxFQUFFLENBQUMsQ0FBQyxLQUFLLEVBQUUsSUFBSTtxQkFDbkIsQ0FBQyxDQUFDO2lCQUNKLENBQUMsQ0FBQztZQUNMLENBQUM7U0FDRjtLQUNGLENBQUM7QUFDSixDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiLyoqXG4gKiBQcm9kdWN0Qm9hcmQgRmVhdHVyZSBNYW5hZ2VtZW50IFRvb2xzXG4gKi9cblxuaW1wb3J0IHsgUHJvZHVjdEJvYXJkQ2xpZW50IH0gZnJvbSAnLi4vY2xpZW50L2FwaS1jbGllbnQuanMnO1xuaW1wb3J0IHtcbiAgVG9vbERlZmluaXRpb24sXG4gIENyZWF0ZUZlYXR1cmVQYXJhbXMsXG4gIFVwZGF0ZUZlYXR1cmVQYXJhbXMsXG4gIExpc3RGZWF0dXJlc1BhcmFtcyxcbiAgRmVhdHVyZVN0YXR1cyxcbiAgdG9vbFJlc3VsdCxcbn0gZnJvbSAnLi4vY2xpZW50L3R5cGVzLmpzJztcbmltcG9ydCB7IGNsZWFuVGV4dCB9IGZyb20gJy4uL3V0aWxzL3Nhbml0aXplLmpzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUZlYXR1cmVUb29scyhjbGllbnQ6IFByb2R1Y3RCb2FyZENsaWVudCk6IFRvb2xEZWZpbml0aW9uW10ge1xuICByZXR1cm4gW1xuICAgIC8vIHBiX2ZlYXR1cmVfY3JlYXRlXG4gICAge1xuICAgICAgbmFtZTogJ3BiX2ZlYXR1cmVfY3JlYXRlJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnQ3JlYXRlIGEgbmV3IGZlYXR1cmUgaW4gUHJvZHVjdEJvYXJkLiBGZWF0dXJlcyByZXByZXNlbnQgcHJvZHVjdCBmdW5jdGlvbmFsaXR5LCB1c2VyIHN0b3JpZXMsIG9yIGl0ZW1zIGluIHlvdXIgcHJvZHVjdCBiYWNrbG9nLicsXG4gICAgICBwYXJhbWV0ZXJzOiB7XG4gICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICBwcm9wZXJ0aWVzOiB7XG4gICAgICAgICAgbmFtZToge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ05hbWUgb2YgdGhlIGZlYXR1cmUgKHJlcXVpcmVkKScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkZXNjcmlwdGlvbjoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0RldGFpbGVkIGRlc2NyaXB0aW9uIG9mIHRoZSBmZWF0dXJlIChzdXBwb3J0cyBIVE1MKScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdGF0dXM6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdGZWF0dXJlIHN0YXR1cycsXG4gICAgICAgICAgICBlbnVtOiBbJ25ldycsICdpbi1wcm9ncmVzcycsICdzaGlwcGVkJywgJ2FyY2hpdmVkJywgJ3Bvc3Rwb25lZCcsICdjYW5kaWRhdGUnXSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHByb2R1Y3RJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0lEIG9mIHRoZSBwYXJlbnQgcHJvZHVjdCB0byBhc3NpZ24gdGhpcyBmZWF0dXJlIHRvJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbXBvbmVudElkOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnSUQgb2YgdGhlIHBhcmVudCBjb21wb25lbnQgdG8gYXNzaWduIHRoaXMgZmVhdHVyZSB0bycsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBwYXJlbnRGZWF0dXJlSWQ6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdJRCBvZiB0aGUgcGFyZW50IGZlYXR1cmUgKGZvciBzdWItZmVhdHVyZXMpJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIG93bmVyRW1haWw6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdFbWFpbCBvZiB0aGUgZmVhdHVyZSBvd25lcicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdGFydERhdGU6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdQbGFubmVkIHN0YXJ0IGRhdGUgKElTTyA4NjAxIGZvcm1hdCknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgZW5kRGF0ZToge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1BsYW5uZWQgZW5kIGRhdGUgKElTTyA4NjAxIGZvcm1hdCknLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHJlcXVpcmVkOiBbJ25hbWUnXSxcbiAgICAgIH0sXG4gICAgICBleGVjdXRlOiBhc3luYyAocGFyYW1zKSA9PiB7XG4gICAgICAgIGNvbnN0IGNyZWF0ZVBhcmFtczogQ3JlYXRlRmVhdHVyZVBhcmFtcyA9IHtcbiAgICAgICAgICBuYW1lOiBwYXJhbXMubmFtZSBhcyBzdHJpbmcsXG4gICAgICAgICAgZGVzY3JpcHRpb246IHBhcmFtcy5kZXNjcmlwdGlvbiBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgc3RhdHVzOiBwYXJhbXMuc3RhdHVzIGFzIEZlYXR1cmVTdGF0dXMgfCB1bmRlZmluZWQsXG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gQnVpbGQgcGFyZW50IHJlZmVyZW5jZVxuICAgICAgICBpZiAocGFyYW1zLnByb2R1Y3RJZCB8fCBwYXJhbXMuY29tcG9uZW50SWQgfHwgcGFyYW1zLnBhcmVudEZlYXR1cmVJZCkge1xuICAgICAgICAgIGNyZWF0ZVBhcmFtcy5wYXJlbnQgPSB7fTtcbiAgICAgICAgICBpZiAocGFyYW1zLnByb2R1Y3RJZCkgY3JlYXRlUGFyYW1zLnBhcmVudC5wcm9kdWN0ID0geyBpZDogcGFyYW1zLnByb2R1Y3RJZCBhcyBzdHJpbmcgfTtcbiAgICAgICAgICBpZiAocGFyYW1zLmNvbXBvbmVudElkKSBjcmVhdGVQYXJhbXMucGFyZW50LmNvbXBvbmVudCA9IHsgaWQ6IHBhcmFtcy5jb21wb25lbnRJZCBhcyBzdHJpbmcgfTtcbiAgICAgICAgICBpZiAocGFyYW1zLnBhcmVudEZlYXR1cmVJZCkgY3JlYXRlUGFyYW1zLnBhcmVudC5mZWF0dXJlID0geyBpZDogcGFyYW1zLnBhcmVudEZlYXR1cmVJZCBhcyBzdHJpbmcgfTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCBvd25lclxuICAgICAgICBpZiAocGFyYW1zLm93bmVyRW1haWwpIHtcbiAgICAgICAgICBjcmVhdGVQYXJhbXMub3duZXIgPSB7IGVtYWlsOiBwYXJhbXMub3duZXJFbWFpbCBhcyBzdHJpbmcgfTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aW1lZnJhbWVcbiAgICAgICAgaWYgKHBhcmFtcy5zdGFydERhdGUgfHwgcGFyYW1zLmVuZERhdGUpIHtcbiAgICAgICAgICBjcmVhdGVQYXJhbXMudGltZWZyYW1lID0ge1xuICAgICAgICAgICAgc3RhcnREYXRlOiBwYXJhbXMuc3RhcnREYXRlIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICAgIGVuZERhdGU6IHBhcmFtcy5lbmREYXRlIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgZmVhdHVyZSA9IGF3YWl0IGNsaWVudC5jcmVhdGVGZWF0dXJlKGNyZWF0ZVBhcmFtcyk7XG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHtcbiAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgIGZlYXR1cmU6IHtcbiAgICAgICAgICAgIGlkOiBmZWF0dXJlLmlkLFxuICAgICAgICAgICAgbmFtZTogZmVhdHVyZS5uYW1lLFxuICAgICAgICAgICAgc3RhdHVzOiBmZWF0dXJlLnN0YXR1cyxcbiAgICAgICAgICAgIHVybDogZmVhdHVyZS5saW5rcz8uaHRtbCxcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSxcblxuICAgIC8vIHBiX2ZlYXR1cmVfbGlzdFxuICAgIHtcbiAgICAgIG5hbWU6ICdwYl9mZWF0dXJlX2xpc3QnLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdMaXN0IGZlYXR1cmVzIGluIFByb2R1Y3RCb2FyZCB3aXRoIG9wdGlvbmFsIGZpbHRlcnMuIFJldHVybnMgZmVhdHVyZXMgZnJvbSB5b3VyIHByb2R1Y3QgYmFja2xvZy4nLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgIHByb2R1Y3RJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0ZpbHRlciBieSBwcm9kdWN0IElEJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbXBvbmVudElkOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnRmlsdGVyIGJ5IGNvbXBvbmVudCBJRCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzdGF0dXM6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdGaWx0ZXIgYnkgc3RhdHVzJyxcbiAgICAgICAgICAgIGVudW06IFsnbmV3JywgJ2luLXByb2dyZXNzJywgJ3NoaXBwZWQnLCAnYXJjaGl2ZWQnLCAncG9zdHBvbmVkJywgJ2NhbmRpZGF0ZSddLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgb3duZXJJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0ZpbHRlciBieSBvd25lciBJRCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBsaW1pdDoge1xuICAgICAgICAgICAgdHlwZTogJ251bWJlcicsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ01heGltdW0gbnVtYmVyIG9mIGZlYXR1cmVzIHRvIHJldHVybiAoZGVmYXVsdDogNTAsIG1heDogNTAwKScsXG4gICAgICAgICAgICBkZWZhdWx0OiA1MCxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgY29uc3QgbGlzdFBhcmFtczogTGlzdEZlYXR1cmVzUGFyYW1zID0ge1xuICAgICAgICAgIHByb2R1Y3RJZDogcGFyYW1zLnByb2R1Y3RJZCBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgY29tcG9uZW50SWQ6IHBhcmFtcy5jb21wb25lbnRJZCBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgc3RhdHVzOiBwYXJhbXMuc3RhdHVzIGFzIEZlYXR1cmVTdGF0dXMgfCB1bmRlZmluZWQsXG4gICAgICAgICAgb3duZXJJZDogcGFyYW1zLm93bmVySWQgYXMgc3RyaW5nIHwgdW5kZWZpbmVkLFxuICAgICAgICAgIGxpbWl0OiBNYXRoLm1pbihwYXJhbXMubGltaXQgYXMgbnVtYmVyIHx8IDUwLCA1MDApLFxuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IGZlYXR1cmVzID0gYXdhaXQgY2xpZW50Lmxpc3RGZWF0dXJlcyhsaXN0UGFyYW1zKTtcbiAgICAgICAgY29uc3QgcmVzdWx0ID0ge1xuICAgICAgICAgIGNvdW50OiBmZWF0dXJlcy5sZW5ndGgsXG4gICAgICAgICAgZmVhdHVyZXM6IGZlYXR1cmVzLm1hcCgoZikgPT4gKHtcbiAgICAgICAgICAgIGlkOiBmLmlkLFxuICAgICAgICAgICAgbmFtZTogZi5uYW1lLFxuICAgICAgICAgICAgc3RhdHVzOiBmLnN0YXR1cyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiBjbGVhblRleHQoZi5kZXNjcmlwdGlvbiwgMjAwKSxcbiAgICAgICAgICAgIG93bmVyOiBmLm93bmVyPy5lbWFpbCxcbiAgICAgICAgICAgIHVybDogZi5saW5rcz8uaHRtbCxcbiAgICAgICAgICB9KSksXG4gICAgICAgIH07XG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHJlc3VsdCk7XG4gICAgICB9LFxuICAgIH0sXG5cbiAgICAvLyBwYl9mZWF0dXJlX2dldFxuICAgIHtcbiAgICAgIG5hbWU6ICdwYl9mZWF0dXJlX2dldCcsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ0dldCBkZXRhaWxlZCBpbmZvcm1hdGlvbiBhYm91dCBhIHNwZWNpZmljIGZlYXR1cmUgYnkgSUQuJyxcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICBpZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0ZlYXR1cmUgSUQnLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHJlcXVpcmVkOiBbJ2lkJ10sXG4gICAgICB9LFxuICAgICAgZXhlY3V0ZTogYXN5bmMgKHBhcmFtcykgPT4ge1xuICAgICAgICBjb25zdCBmZWF0dXJlID0gYXdhaXQgY2xpZW50LmdldEZlYXR1cmUocGFyYW1zLmlkIGFzIHN0cmluZyk7XG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHtcbiAgICAgICAgICBpZDogZmVhdHVyZS5pZCxcbiAgICAgICAgICBuYW1lOiBmZWF0dXJlLm5hbWUsXG4gICAgICAgICAgZGVzY3JpcHRpb246IGZlYXR1cmUuZGVzY3JpcHRpb24sXG4gICAgICAgICAgc3RhdHVzOiBmZWF0dXJlLnN0YXR1cyxcbiAgICAgICAgICBvd25lcjogZmVhdHVyZS5vd25lcj8uZW1haWwsXG4gICAgICAgICAgcGFyZW50OiBmZWF0dXJlLnBhcmVudCxcbiAgICAgICAgICB0aW1lZnJhbWU6IGZlYXR1cmUudGltZWZyYW1lLFxuICAgICAgICAgIGNyZWF0ZWRBdDogZmVhdHVyZS5jcmVhdGVkQXQsXG4gICAgICAgICAgdXBkYXRlZEF0OiBmZWF0dXJlLnVwZGF0ZWRBdCxcbiAgICAgICAgICB1cmw6IGZlYXR1cmUubGlua3M/Lmh0bWwsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuXG4gICAgLy8gcGJfZmVhdHVyZV91cGRhdGVcbiAgICB7XG4gICAgICBuYW1lOiAncGJfZmVhdHVyZV91cGRhdGUnLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdVcGRhdGUgYW4gZXhpc3RpbmcgZmVhdHVyZSBpbiBQcm9kdWN0Qm9hcmQuIE9ubHkgcHJvdmlkZWQgZmllbGRzIHdpbGwgYmUgdXBkYXRlZC4nLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgIGlkOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnRmVhdHVyZSBJRCB0byB1cGRhdGUnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgbmFtZToge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ05ldyBuYW1lIGZvciB0aGUgZmVhdHVyZScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBkZXNjcmlwdGlvbjoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ05ldyBkZXNjcmlwdGlvbiAoc3VwcG9ydHMgSFRNTCknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc3RhdHVzOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTmV3IHN0YXR1cycsXG4gICAgICAgICAgICBlbnVtOiBbJ25ldycsICdpbi1wcm9ncmVzcycsICdzaGlwcGVkJywgJ2FyY2hpdmVkJywgJ3Bvc3Rwb25lZCcsICdjYW5kaWRhdGUnXSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHByb2R1Y3RJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ01vdmUgdG8gYSBkaWZmZXJlbnQgcHJvZHVjdCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb21wb25lbnRJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ01vdmUgdG8gYSBkaWZmZXJlbnQgY29tcG9uZW50JyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIG93bmVyRW1haWw6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdOZXcgb3duZXIgZW1haWwnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgc3RhcnREYXRlOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTmV3IHN0YXJ0IGRhdGUgKElTTyA4NjAxKScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBlbmREYXRlOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTmV3IGVuZCBkYXRlIChJU08gODYwMSknLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHJlcXVpcmVkOiBbJ2lkJ10sXG4gICAgICB9LFxuICAgICAgZXhlY3V0ZTogYXN5bmMgKHBhcmFtcykgPT4ge1xuICAgICAgICBjb25zdCB1cGRhdGVQYXJhbXM6IFVwZGF0ZUZlYXR1cmVQYXJhbXMgPSB7fTtcblxuICAgICAgICBpZiAocGFyYW1zLm5hbWUpIHVwZGF0ZVBhcmFtcy5uYW1lID0gcGFyYW1zLm5hbWUgYXMgc3RyaW5nO1xuICAgICAgICBpZiAocGFyYW1zLmRlc2NyaXB0aW9uKSB1cGRhdGVQYXJhbXMuZGVzY3JpcHRpb24gPSBwYXJhbXMuZGVzY3JpcHRpb24gYXMgc3RyaW5nO1xuICAgICAgICBpZiAocGFyYW1zLnN0YXR1cykgdXBkYXRlUGFyYW1zLnN0YXR1cyA9IHBhcmFtcy5zdGF0dXMgYXMgRmVhdHVyZVN0YXR1cztcblxuICAgICAgICBpZiAocGFyYW1zLnByb2R1Y3RJZCB8fCBwYXJhbXMuY29tcG9uZW50SWQpIHtcbiAgICAgICAgICB1cGRhdGVQYXJhbXMucGFyZW50ID0ge307XG4gICAgICAgICAgaWYgKHBhcmFtcy5wcm9kdWN0SWQpIHVwZGF0ZVBhcmFtcy5wYXJlbnQucHJvZHVjdCA9IHsgaWQ6IHBhcmFtcy5wcm9kdWN0SWQgYXMgc3RyaW5nIH07XG4gICAgICAgICAgaWYgKHBhcmFtcy5jb21wb25lbnRJZCkgdXBkYXRlUGFyYW1zLnBhcmVudC5jb21wb25lbnQgPSB7IGlkOiBwYXJhbXMuY29tcG9uZW50SWQgYXMgc3RyaW5nIH07XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocGFyYW1zLm93bmVyRW1haWwpIHtcbiAgICAgICAgICB1cGRhdGVQYXJhbXMub3duZXIgPSB7IGVtYWlsOiBwYXJhbXMub3duZXJFbWFpbCBhcyBzdHJpbmcgfTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChwYXJhbXMuc3RhcnREYXRlIHx8IHBhcmFtcy5lbmREYXRlKSB7XG4gICAgICAgICAgdXBkYXRlUGFyYW1zLnRpbWVmcmFtZSA9IHtcbiAgICAgICAgICAgIHN0YXJ0RGF0ZTogcGFyYW1zLnN0YXJ0RGF0ZSBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgICBlbmREYXRlOiBwYXJhbXMuZW5kRGF0ZSBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGZlYXR1cmUgPSBhd2FpdCBjbGllbnQudXBkYXRlRmVhdHVyZShwYXJhbXMuaWQgYXMgc3RyaW5nLCB1cGRhdGVQYXJhbXMpO1xuICAgICAgICByZXR1cm4gdG9vbFJlc3VsdCh7XG4gICAgICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgICAgICBmZWF0dXJlOiB7XG4gICAgICAgICAgICBpZDogZmVhdHVyZS5pZCxcbiAgICAgICAgICAgIG5hbWU6IGZlYXR1cmUubmFtZSxcbiAgICAgICAgICAgIHN0YXR1czogZmVhdHVyZS5zdGF0dXMsXG4gICAgICAgICAgICB1cmw6IGZlYXR1cmUubGlua3M/Lmh0bWwsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0sXG5cbiAgICAvLyBwYl9mZWF0dXJlX2RlbGV0ZVxuICAgIHtcbiAgICAgIG5hbWU6ICdwYl9mZWF0dXJlX2RlbGV0ZScsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ0FyY2hpdmUvZGVsZXRlIGEgZmVhdHVyZSBmcm9tIFByb2R1Y3RCb2FyZC4gVGhpcyBhY3Rpb24gY2FuIGJlIHVuZG9uZSBpbiBQcm9kdWN0Qm9hcmQuJyxcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICBpZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0ZlYXR1cmUgSUQgdG8gZGVsZXRlJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICByZXF1aXJlZDogWydpZCddLFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgYXdhaXQgY2xpZW50LmRlbGV0ZUZlYXR1cmUocGFyYW1zLmlkIGFzIHN0cmluZyk7XG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHtcbiAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgIG1lc3NhZ2U6IGBGZWF0dXJlICR7cGFyYW1zLmlkfSBoYXMgYmVlbiBhcmNoaXZlZGAsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuXG4gICAgLy8gcGJfZmVhdHVyZV9zZWFyY2hcbiAgICB7XG4gICAgICBuYW1lOiAncGJfZmVhdHVyZV9zZWFyY2gnLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdTZWFyY2ggZm9yIGZlYXR1cmVzIGJ5IG5hbWUgb3IgZGVzY3JpcHRpb24uIFJldHVybnMgbWF0Y2hpbmcgZmVhdHVyZXMgb3JkZXJlZCBieSByZWxldmFuY2UuJyxcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICBxdWVyeToge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1NlYXJjaCBxdWVyeSAoc2VhcmNoZXMgbmFtZSBhbmQgZGVzY3JpcHRpb24pJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGxpbWl0OiB7XG4gICAgICAgICAgICB0eXBlOiAnbnVtYmVyJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTWF4aW11bSByZXN1bHRzIHRvIHJldHVybiAoZGVmYXVsdDogMjApJyxcbiAgICAgICAgICAgIGRlZmF1bHQ6IDIwLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHJlcXVpcmVkOiBbJ3F1ZXJ5J10sXG4gICAgICB9LFxuICAgICAgZXhlY3V0ZTogYXN5bmMgKHBhcmFtcykgPT4ge1xuICAgICAgICBjb25zdCBmZWF0dXJlcyA9IGF3YWl0IGNsaWVudC5zZWFyY2hGZWF0dXJlcyhcbiAgICAgICAgICBwYXJhbXMucXVlcnkgYXMgc3RyaW5nLFxuICAgICAgICAgIHBhcmFtcy5saW1pdCBhcyBudW1iZXIgfHwgMjBcbiAgICAgICAgKTtcbiAgICAgICAgcmV0dXJuIHRvb2xSZXN1bHQoe1xuICAgICAgICAgIGNvdW50OiBmZWF0dXJlcy5sZW5ndGgsXG4gICAgICAgICAgZmVhdHVyZXM6IGZlYXR1cmVzLm1hcCgoZikgPT4gKHtcbiAgICAgICAgICAgIGlkOiBmLmlkLFxuICAgICAgICAgICAgbmFtZTogZi5uYW1lLFxuICAgICAgICAgICAgc3RhdHVzOiBmLnN0YXR1cyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiBjbGVhblRleHQoZi5kZXNjcmlwdGlvbiwgMjAwKSxcbiAgICAgICAgICAgIHVybDogZi5saW5rcz8uaHRtbCxcbiAgICAgICAgICB9KSksXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuICBdO1xufVxuIl19