/**
 * ProductBoard Search and User Tools
 */
import { toolResult } from '../client/types.js';
export function createSearchTools(client) {
    return [
        // pb_search
        {
            name: 'pb_search',
            description: 'Global search across ProductBoard. Searches features, products, components, and notes by name, title, or content.',
            parameters: {
                type: 'object',
                properties: {
                    query: {
                        type: 'string',
                        description: 'Search query text',
                    },
                    type: {
                        type: 'string',
                        description: 'Limit search to specific type',
                        enum: ['feature', 'product', 'component', 'note'],
                    },
                    limit: {
                        type: 'number',
                        description: 'Maximum results to return (default: 25)',
                        default: 25,
                    },
                },
                required: ['query'],
            },
            execute: async (params) => {
                const searchParams = {
                    query: params.query,
                    type: params.type,
                    limit: params.limit || 25,
                };
                const results = await client.search(searchParams);
                // Group results by type
                const grouped = {
                    features: [],
                    products: [],
                    components: [],
                    notes: [],
                };
                for (const result of results) {
                    const key = result.type + 's';
                    if (grouped[key]) {
                        grouped[key].push({
                            id: result.id,
                            name: result.name || result.title,
                            description: result.description || result.content,
                            url: result.links?.html,
                        });
                    }
                }
                return toolResult({
                    totalCount: results.length,
                    query: params.query,
                    results: grouped,
                });
            },
        },
        // pb_user_current
        {
            name: 'pb_user_current',
            description: 'Validate the API token and confirm access to ProductBoard. Note: ProductBoard API does not expose current user details.',
            parameters: {
                type: 'object',
                properties: {},
            },
            execute: async () => {
                await client.getCurrentUser();
                return toolResult({
                    authenticated: true,
                    message: 'API token is valid and has access to ProductBoard',
                    note: 'ProductBoard API does not provide current user details. Use pb_user_list to see workspace members.',
                });
            },
        },
        // pb_user_list
        {
            name: 'pb_user_list',
            description: 'List customer/feedback users in ProductBoard. These are people who have provided feedback, not workspace team members.',
            parameters: {
                type: 'object',
                properties: {
                    limit: {
                        type: 'number',
                        description: 'Maximum number of users to return (default: 100)',
                        default: 100,
                    },
                },
            },
            execute: async (params) => {
                const users = await client.listUsers({
                    limit: params.limit || 100,
                });
                return toolResult({
                    count: users.length,
                    users: users.map((u) => ({
                        id: u.id,
                        email: u.email,
                        name: u.name,
                    })),
                });
            },
        },
    ];
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2VhcmNoLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3Rvb2xzL3NlYXJjaC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQTs7R0FFRztBQUdILE9BQU8sRUFBZ0MsVUFBVSxFQUFFLE1BQU0sb0JBQW9CLENBQUM7QUFFOUUsTUFBTSxVQUFVLGlCQUFpQixDQUFDLE1BQTBCO0lBQzFELE9BQU87UUFDTCxZQUFZO1FBQ1o7WUFDRSxJQUFJLEVBQUUsV0FBVztZQUNqQixXQUFXLEVBQ1QsbUhBQW1IO1lBQ3JILFVBQVUsRUFBRTtnQkFDVixJQUFJLEVBQUUsUUFBUTtnQkFDZCxVQUFVLEVBQUU7b0JBQ1YsS0FBSyxFQUFFO3dCQUNMLElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSxtQkFBbUI7cUJBQ2pDO29CQUNELElBQUksRUFBRTt3QkFDSixJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUsK0JBQStCO3dCQUM1QyxJQUFJLEVBQUUsQ0FBQyxTQUFTLEVBQUUsU0FBUyxFQUFFLFdBQVcsRUFBRSxNQUFNLENBQUM7cUJBQ2xEO29CQUNELEtBQUssRUFBRTt3QkFDTCxJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUseUNBQXlDO3dCQUN0RCxPQUFPLEVBQUUsRUFBRTtxQkFDWjtpQkFDRjtnQkFDRCxRQUFRLEVBQUUsQ0FBQyxPQUFPLENBQUM7YUFDcEI7WUFDRCxPQUFPLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRSxFQUFFO2dCQUN4QixNQUFNLFlBQVksR0FBaUI7b0JBQ2pDLEtBQUssRUFBRSxNQUFNLENBQUMsS0FBZTtvQkFDN0IsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFnRTtvQkFDN0UsS0FBSyxFQUFFLE1BQU0sQ0FBQyxLQUFlLElBQUksRUFBRTtpQkFDcEMsQ0FBQztnQkFFRixNQUFNLE9BQU8sR0FBRyxNQUFNLE1BQU0sQ0FBQyxNQUFNLENBQUMsWUFBWSxDQUFDLENBQUM7Z0JBRWxELHdCQUF3QjtnQkFDeEIsTUFBTSxPQUFPLEdBQThCO29CQUN6QyxRQUFRLEVBQUUsRUFBRTtvQkFDWixRQUFRLEVBQUUsRUFBRTtvQkFDWixVQUFVLEVBQUUsRUFBRTtvQkFDZCxLQUFLLEVBQUUsRUFBRTtpQkFDVixDQUFDO2dCQUVGLEtBQUssTUFBTSxNQUFNLElBQUksT0FBTyxFQUFFLENBQUM7b0JBQzdCLE1BQU0sR0FBRyxHQUFHLE1BQU0sQ0FBQyxJQUFJLEdBQUcsR0FBRyxDQUFDO29CQUM5QixJQUFJLE9BQU8sQ0FBQyxHQUFHLENBQUMsRUFBRSxDQUFDO3dCQUNqQixPQUFPLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDOzRCQUNoQixFQUFFLEVBQUUsTUFBTSxDQUFDLEVBQUU7NEJBQ2IsSUFBSSxFQUFFLE1BQU0sQ0FBQyxJQUFJLElBQUksTUFBTSxDQUFDLEtBQUs7NEJBQ2pDLFdBQVcsRUFBRSxNQUFNLENBQUMsV0FBVyxJQUFJLE1BQU0sQ0FBQyxPQUFPOzRCQUNqRCxHQUFHLEVBQUUsTUFBTSxDQUFDLEtBQUssRUFBRSxJQUFJO3lCQUN4QixDQUFDLENBQUM7b0JBQ0wsQ0FBQztnQkFDSCxDQUFDO2dCQUVELE9BQU8sVUFBVSxDQUFDO29CQUNoQixVQUFVLEVBQUUsT0FBTyxDQUFDLE1BQU07b0JBQzFCLEtBQUssRUFBRSxNQUFNLENBQUMsS0FBSztvQkFDbkIsT0FBTyxFQUFFLE9BQU87aUJBQ2pCLENBQUMsQ0FBQztZQUNMLENBQUM7U0FDRjtRQUVELGtCQUFrQjtRQUNsQjtZQUNFLElBQUksRUFBRSxpQkFBaUI7WUFDdkIsV0FBVyxFQUNULHlIQUF5SDtZQUMzSCxVQUFVLEVBQUU7Z0JBQ1YsSUFBSSxFQUFFLFFBQVE7Z0JBQ2QsVUFBVSxFQUFFLEVBQUU7YUFDZjtZQUNELE9BQU8sRUFBRSxLQUFLLElBQUksRUFBRTtnQkFDbEIsTUFBTSxNQUFNLENBQUMsY0FBYyxFQUFFLENBQUM7Z0JBQzlCLE9BQU8sVUFBVSxDQUFDO29CQUNoQixhQUFhLEVBQUUsSUFBSTtvQkFDbkIsT0FBTyxFQUFFLG1EQUFtRDtvQkFDNUQsSUFBSSxFQUFFLG9HQUFvRztpQkFDM0csQ0FBQyxDQUFDO1lBQ0wsQ0FBQztTQUNGO1FBRUQsZUFBZTtRQUNmO1lBQ0UsSUFBSSxFQUFFLGNBQWM7WUFDcEIsV0FBVyxFQUNULHdIQUF3SDtZQUMxSCxVQUFVLEVBQUU7Z0JBQ1YsSUFBSSxFQUFFLFFBQVE7Z0JBQ2QsVUFBVSxFQUFFO29CQUNWLEtBQUssRUFBRTt3QkFDTCxJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUsa0RBQWtEO3dCQUMvRCxPQUFPLEVBQUUsR0FBRztxQkFDYjtpQkFDRjthQUNGO1lBQ0QsT0FBTyxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsRUFBRTtnQkFDeEIsTUFBTSxLQUFLLEdBQUcsTUFBTSxNQUFNLENBQUMsU0FBUyxDQUFDO29CQUNuQyxLQUFLLEVBQUUsTUFBTSxDQUFDLEtBQWUsSUFBSSxHQUFHO2lCQUNyQyxDQUFDLENBQUM7Z0JBQ0gsT0FBTyxVQUFVLENBQUM7b0JBQ2hCLEtBQUssRUFBRSxLQUFLLENBQUMsTUFBTTtvQkFDbkIsS0FBSyxFQUFFLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsRUFBRSxDQUFDLENBQUM7d0JBQ3ZCLEVBQUUsRUFBRSxDQUFDLENBQUMsRUFBRTt3QkFDUixLQUFLLEVBQUUsQ0FBQyxDQUFDLEtBQUs7d0JBQ2QsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJO3FCQUNiLENBQUMsQ0FBQztpQkFDSixDQUFDLENBQUM7WUFDTCxDQUFDO1NBQ0Y7S0FDRixDQUFDO0FBQ0osQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogUHJvZHVjdEJvYXJkIFNlYXJjaCBhbmQgVXNlciBUb29sc1xuICovXG5cbmltcG9ydCB7IFByb2R1Y3RCb2FyZENsaWVudCB9IGZyb20gJy4uL2NsaWVudC9hcGktY2xpZW50LmpzJztcbmltcG9ydCB7IFRvb2xEZWZpbml0aW9uLCBTZWFyY2hQYXJhbXMsIHRvb2xSZXN1bHQgfSBmcm9tICcuLi9jbGllbnQvdHlwZXMuanMnO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlU2VhcmNoVG9vbHMoY2xpZW50OiBQcm9kdWN0Qm9hcmRDbGllbnQpOiBUb29sRGVmaW5pdGlvbltdIHtcbiAgcmV0dXJuIFtcbiAgICAvLyBwYl9zZWFyY2hcbiAgICB7XG4gICAgICBuYW1lOiAncGJfc2VhcmNoJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnR2xvYmFsIHNlYXJjaCBhY3Jvc3MgUHJvZHVjdEJvYXJkLiBTZWFyY2hlcyBmZWF0dXJlcywgcHJvZHVjdHMsIGNvbXBvbmVudHMsIGFuZCBub3RlcyBieSBuYW1lLCB0aXRsZSwgb3IgY29udGVudC4nLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgIHF1ZXJ5OiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnU2VhcmNoIHF1ZXJ5IHRleHQnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdHlwZToge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0xpbWl0IHNlYXJjaCB0byBzcGVjaWZpYyB0eXBlJyxcbiAgICAgICAgICAgIGVudW06IFsnZmVhdHVyZScsICdwcm9kdWN0JywgJ2NvbXBvbmVudCcsICdub3RlJ10sXG4gICAgICAgICAgfSxcbiAgICAgICAgICBsaW1pdDoge1xuICAgICAgICAgICAgdHlwZTogJ251bWJlcicsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ01heGltdW0gcmVzdWx0cyB0byByZXR1cm4gKGRlZmF1bHQ6IDI1KScsXG4gICAgICAgICAgICBkZWZhdWx0OiAyNSxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICByZXF1aXJlZDogWydxdWVyeSddLFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgY29uc3Qgc2VhcmNoUGFyYW1zOiBTZWFyY2hQYXJhbXMgPSB7XG4gICAgICAgICAgcXVlcnk6IHBhcmFtcy5xdWVyeSBhcyBzdHJpbmcsXG4gICAgICAgICAgdHlwZTogcGFyYW1zLnR5cGUgYXMgJ2ZlYXR1cmUnIHwgJ25vdGUnIHwgJ3Byb2R1Y3QnIHwgJ2NvbXBvbmVudCcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgbGltaXQ6IHBhcmFtcy5saW1pdCBhcyBudW1iZXIgfHwgMjUsXG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc3QgcmVzdWx0cyA9IGF3YWl0IGNsaWVudC5zZWFyY2goc2VhcmNoUGFyYW1zKTtcblxuICAgICAgICAvLyBHcm91cCByZXN1bHRzIGJ5IHR5cGVcbiAgICAgICAgY29uc3QgZ3JvdXBlZDogUmVjb3JkPHN0cmluZywgdW5rbm93bltdPiA9IHtcbiAgICAgICAgICBmZWF0dXJlczogW10sXG4gICAgICAgICAgcHJvZHVjdHM6IFtdLFxuICAgICAgICAgIGNvbXBvbmVudHM6IFtdLFxuICAgICAgICAgIG5vdGVzOiBbXSxcbiAgICAgICAgfTtcblxuICAgICAgICBmb3IgKGNvbnN0IHJlc3VsdCBvZiByZXN1bHRzKSB7XG4gICAgICAgICAgY29uc3Qga2V5ID0gcmVzdWx0LnR5cGUgKyAncyc7XG4gICAgICAgICAgaWYgKGdyb3VwZWRba2V5XSkge1xuICAgICAgICAgICAgZ3JvdXBlZFtrZXldLnB1c2goe1xuICAgICAgICAgICAgICBpZDogcmVzdWx0LmlkLFxuICAgICAgICAgICAgICBuYW1lOiByZXN1bHQubmFtZSB8fCByZXN1bHQudGl0bGUsXG4gICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiByZXN1bHQuZGVzY3JpcHRpb24gfHwgcmVzdWx0LmNvbnRlbnQsXG4gICAgICAgICAgICAgIHVybDogcmVzdWx0LmxpbmtzPy5odG1sLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHRvb2xSZXN1bHQoe1xuICAgICAgICAgIHRvdGFsQ291bnQ6IHJlc3VsdHMubGVuZ3RoLFxuICAgICAgICAgIHF1ZXJ5OiBwYXJhbXMucXVlcnksXG4gICAgICAgICAgcmVzdWx0czogZ3JvdXBlZCxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0sXG5cbiAgICAvLyBwYl91c2VyX2N1cnJlbnRcbiAgICB7XG4gICAgICBuYW1lOiAncGJfdXNlcl9jdXJyZW50JyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnVmFsaWRhdGUgdGhlIEFQSSB0b2tlbiBhbmQgY29uZmlybSBhY2Nlc3MgdG8gUHJvZHVjdEJvYXJkLiBOb3RlOiBQcm9kdWN0Qm9hcmQgQVBJIGRvZXMgbm90IGV4cG9zZSBjdXJyZW50IHVzZXIgZGV0YWlscy4nLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge30sXG4gICAgICB9LFxuICAgICAgZXhlY3V0ZTogYXN5bmMgKCkgPT4ge1xuICAgICAgICBhd2FpdCBjbGllbnQuZ2V0Q3VycmVudFVzZXIoKTtcbiAgICAgICAgcmV0dXJuIHRvb2xSZXN1bHQoe1xuICAgICAgICAgIGF1dGhlbnRpY2F0ZWQ6IHRydWUsXG4gICAgICAgICAgbWVzc2FnZTogJ0FQSSB0b2tlbiBpcyB2YWxpZCBhbmQgaGFzIGFjY2VzcyB0byBQcm9kdWN0Qm9hcmQnLFxuICAgICAgICAgIG5vdGU6ICdQcm9kdWN0Qm9hcmQgQVBJIGRvZXMgbm90IHByb3ZpZGUgY3VycmVudCB1c2VyIGRldGFpbHMuIFVzZSBwYl91c2VyX2xpc3QgdG8gc2VlIHdvcmtzcGFjZSBtZW1iZXJzLicsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuXG4gICAgLy8gcGJfdXNlcl9saXN0XG4gICAge1xuICAgICAgbmFtZTogJ3BiX3VzZXJfbGlzdCcsXG4gICAgICBkZXNjcmlwdGlvbjpcbiAgICAgICAgJ0xpc3QgY3VzdG9tZXIvZmVlZGJhY2sgdXNlcnMgaW4gUHJvZHVjdEJvYXJkLiBUaGVzZSBhcmUgcGVvcGxlIHdobyBoYXZlIHByb3ZpZGVkIGZlZWRiYWNrLCBub3Qgd29ya3NwYWNlIHRlYW0gbWVtYmVycy4nLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgIGxpbWl0OiB7XG4gICAgICAgICAgICB0eXBlOiAnbnVtYmVyJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTWF4aW11bSBudW1iZXIgb2YgdXNlcnMgdG8gcmV0dXJuIChkZWZhdWx0OiAxMDApJyxcbiAgICAgICAgICAgIGRlZmF1bHQ6IDEwMCxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgY29uc3QgdXNlcnMgPSBhd2FpdCBjbGllbnQubGlzdFVzZXJzKHtcbiAgICAgICAgICBsaW1pdDogcGFyYW1zLmxpbWl0IGFzIG51bWJlciB8fCAxMDAsXG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gdG9vbFJlc3VsdCh7XG4gICAgICAgICAgY291bnQ6IHVzZXJzLmxlbmd0aCxcbiAgICAgICAgICB1c2VyczogdXNlcnMubWFwKCh1KSA9PiAoe1xuICAgICAgICAgICAgaWQ6IHUuaWQsXG4gICAgICAgICAgICBlbWFpbDogdS5lbWFpbCxcbiAgICAgICAgICAgIG5hbWU6IHUubmFtZSxcbiAgICAgICAgICB9KSksXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuICBdO1xufVxuIl19