/**
 * ProductBoard Product Management Tools
 */
import { toolResult } from '../client/types.js';
import { cleanText } from '../utils/sanitize.js';
export function createProductTools(client) {
    return [
        // pb_product_list
        {
            name: 'pb_product_list',
            description: 'List all products in the ProductBoard workspace. Products are top-level containers for organizing features.',
            parameters: {
                type: 'object',
                properties: {
                    limit: {
                        type: 'number',
                        description: 'Maximum number of products to return (default: 50)',
                        default: 50,
                    },
                },
            },
            execute: async (params) => {
                const products = await client.listProducts({
                    limit: params.limit || 50,
                });
                const result = {
                    count: products.length,
                    products: products.map((p) => ({
                        id: p.id,
                        name: p.name,
                        description: cleanText(p.description, 200),
                        createdAt: p.createdAt,
                        url: p.links?.html,
                    })),
                };
                return toolResult(result);
            },
        },
        // pb_product_get
        {
            name: 'pb_product_get',
            description: 'Get detailed information about a specific product by ID, including its components.',
            parameters: {
                type: 'object',
                properties: {
                    id: {
                        type: 'string',
                        description: 'Product ID',
                    },
                    includeComponents: {
                        type: 'boolean',
                        description: 'Include the list of components under this product',
                        default: true,
                    },
                },
                required: ['id'],
            },
            execute: async (params) => {
                const product = await client.getProduct(params.id);
                const result = {
                    id: product.id,
                    name: product.name,
                    description: product.description,
                    createdAt: product.createdAt,
                    updatedAt: product.updatedAt,
                    url: product.links?.html,
                };
                // Optionally include components
                if (params.includeComponents !== false) {
                    const components = await client.listComponents({
                        productId: product.id,
                        limit: 100,
                    });
                    result.components = components.map((c) => ({
                        id: c.id,
                        name: c.name,
                        description: cleanText(c.description, 200),
                    }));
                    result.componentCount = components.length;
                }
                return toolResult(result);
            },
        },
        // pb_product_hierarchy
        {
            name: 'pb_product_hierarchy',
            description: 'Get the complete product hierarchy including all products and their components. Useful for understanding the workspace structure.',
            parameters: {
                type: 'object',
                properties: {},
            },
            execute: async () => {
                const hierarchy = await client.getProductHierarchy();
                // Build tree structure
                const productMap = new Map();
                // Initialize products
                for (const product of hierarchy.products) {
                    productMap.set(product.id, {
                        id: product.id,
                        name: product.name,
                        description: cleanText(product.description, 200),
                        components: [],
                    });
                }
                // Build component tree (components can be nested)
                const componentMap = new Map();
                for (const component of hierarchy.components) {
                    componentMap.set(component.id, {
                        ...component,
                        subcomponents: [],
                    });
                }
                // Assign components to parents
                for (const component of hierarchy.components) {
                    const comp = componentMap.get(component.id);
                    if (component.parent?.product?.id) {
                        // Top-level component under a product
                        const product = productMap.get(component.parent.product.id);
                        if (product) {
                            product.components.push({
                                id: comp.id,
                                name: comp.name,
                                description: cleanText(comp.description, 200),
                                subcomponents: comp.subcomponents,
                            });
                        }
                    }
                    else if (component.parent?.component?.id) {
                        // Nested component
                        const parent = componentMap.get(component.parent.component.id);
                        if (parent) {
                            parent.subcomponents.push({
                                id: comp.id,
                                name: comp.name,
                            });
                        }
                    }
                }
                return toolResult({
                    productCount: hierarchy.products.length,
                    componentCount: hierarchy.components.length,
                    hierarchy: Array.from(productMap.values()),
                });
            },
        },
    ];
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJvZHVjdHMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvdG9vbHMvcHJvZHVjdHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUE7O0dBRUc7QUFHSCxPQUFPLEVBQWtCLFVBQVUsRUFBRSxNQUFNLG9CQUFvQixDQUFDO0FBQ2hFLE9BQU8sRUFBRSxTQUFTLEVBQUUsTUFBTSxzQkFBc0IsQ0FBQztBQUVqRCxNQUFNLFVBQVUsa0JBQWtCLENBQUMsTUFBMEI7SUFDM0QsT0FBTztRQUNMLGtCQUFrQjtRQUNsQjtZQUNFLElBQUksRUFBRSxpQkFBaUI7WUFDdkIsV0FBVyxFQUNULDZHQUE2RztZQUMvRyxVQUFVLEVBQUU7Z0JBQ1YsSUFBSSxFQUFFLFFBQVE7Z0JBQ2QsVUFBVSxFQUFFO29CQUNWLEtBQUssRUFBRTt3QkFDTCxJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUsb0RBQW9EO3dCQUNqRSxPQUFPLEVBQUUsRUFBRTtxQkFDWjtpQkFDRjthQUNGO1lBQ0QsT0FBTyxFQUFFLEtBQUssRUFBRSxNQUFNLEVBQUUsRUFBRTtnQkFDeEIsTUFBTSxRQUFRLEdBQUcsTUFBTSxNQUFNLENBQUMsWUFBWSxDQUFDO29CQUN6QyxLQUFLLEVBQUUsTUFBTSxDQUFDLEtBQWUsSUFBSSxFQUFFO2lCQUNwQyxDQUFDLENBQUM7Z0JBQ0gsTUFBTSxNQUFNLEdBQUc7b0JBQ2IsS0FBSyxFQUFFLFFBQVEsQ0FBQyxNQUFNO29CQUN0QixRQUFRLEVBQUUsUUFBUSxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQzt3QkFDN0IsRUFBRSxFQUFFLENBQUMsQ0FBQyxFQUFFO3dCQUNSLElBQUksRUFBRSxDQUFDLENBQUMsSUFBSTt3QkFDWixXQUFXLEVBQUUsU0FBUyxDQUFDLENBQUMsQ0FBQyxXQUFXLEVBQUUsR0FBRyxDQUFDO3dCQUMxQyxTQUFTLEVBQUUsQ0FBQyxDQUFDLFNBQVM7d0JBQ3RCLEdBQUcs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QUMsU0FBUyxDQUFDLE1BQU0sQ0FBQyxTQUFTLENBQUMsRUFBRSxDQUFDLENBQUM7d0JBQy9ELElBQUksTUFBTSxFQUFFLENBQUM7NEJBQ1gsTUFBTSxDQUFDLGFBQWEsQ0FBQyxJQUFJLENBQUM7Z0NBQ3hCLEVBQUUsRUFBRSxJQUFJLENBQUMsRUFBRTtnQ0FDWCxJQUFJLEVBQUUsSUFBSSxDQUFDLElBQUk7NkJBQ2hCLENBQUMsQ0FBQzt3QkFDTCxDQUFDO29CQUNILENBQUM7Z0JBQ0gsQ0FBQztnQkFFRCxPQUFPLFVBQVUsQ0FBQztvQkFDaEIsWUFBWSxFQUFFLFNBQVMsQ0FBQyxRQUFRLENBQUMsTUFBTTtvQkFDdkMsY0FBYyxFQUFFLFNBQVMsQ0FBQyxVQUFVLENBQUMsTUFBTTtvQkFDM0MsU0FBUyxFQUFFLEtBQUssQ0FBQyxJQUFJLENBQUMsVUFBVSxDQUFDLE1BQU0sRUFBRSxDQUFDO2lCQUMzQyxDQUFDLENBQUM7WUFDTCxDQUFDO1NBQ0Y7S0FDRixDQUFDO0FBQ0osQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogUHJvZHVjdEJvYXJkIFByb2R1Y3QgTWFuYWdlbWVudCBUb29sc1xuICovXG5cbmltcG9ydCB7IFByb2R1Y3RCb2FyZENsaWVudCB9IGZyb20gJy4uL2NsaWVudC9hcGktY2xpZW50LmpzJztcbmltcG9ydCB7IFRvb2xEZWZpbml0aW9uLCB0b29sUmVzdWx0IH0gZnJvbSAnLi4vY2xpZW50L3R5cGVzLmpzJztcbmltcG9ydCB7IGNsZWFuVGV4dCB9IGZyb20gJy4uL3V0aWxzL3Nhbml0aXplLmpzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZVByb2R1Y3RUb29scyhjbGllbnQ6IFByb2R1Y3RCb2FyZENsaWVudCk6IFRvb2xEZWZpbml0aW9uW10ge1xuICByZXR1cm4gW1xuICAgIC8vIHBiX3Byb2R1Y3RfbGlzdFxuICAgIHtcbiAgICAgIG5hbWU6ICdwYl9wcm9kdWN0X2xpc3QnLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdMaXN0IGFsbCBwcm9kdWN0cyBpbiB0aGUgUHJvZHVjdEJvYXJkIHdvcmtzcGFjZS4gUHJvZHVjdHMgYXJlIHRvcC1sZXZlbCBjb250YWluZXJzIGZvciBvcmdhbml6aW5nIGZlYXR1cmVzLicsXG4gICAgICBwYXJhbWV0ZXJzOiB7XG4gICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICBwcm9wZXJ0aWVzOiB7XG4gICAgICAgICAgbGltaXQ6IHtcbiAgICAgICAgICAgIHR5cGU6ICdudW1iZXInLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdNYXhpbXVtIG51bWJlciBvZiBwcm9kdWN0cyB0byByZXR1cm4gKGRlZmF1bHQ6IDUwKScsXG4gICAgICAgICAgICBkZWZhdWx0OiA1MCxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgY29uc3QgcHJvZHVjdHMgPSBhd2FpdCBjbGllbnQubGlzdFByb2R1Y3RzKHtcbiAgICAgICAgICBsaW1pdDogcGFyYW1zLmxpbWl0IGFzIG51bWJlciB8fCA1MCxcbiAgICAgICAgfSk7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IHtcbiAgICAgICAgICBjb3VudDogcHJvZHVjdHMubGVuZ3RoLFxuICAgICAgICAgIHByb2R1Y3RzOiBwcm9kdWN0cy5tYXAoKHApID0+ICh7XG4gICAgICAgICAgICBpZDogcC5pZCxcbiAgICAgICAgICAgIG5hbWU6IHAubmFtZSxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiBjbGVhblRleHQocC5kZXNjcmlwdGlvbiwgMjAwKSxcbiAgICAgICAgICAgIGNyZWF0ZWRBdDogcC5jcmVhdGVkQXQsXG4gICAgICAgICAgICB1cmw6IHAubGlua3M/Lmh0bWwsXG4gICAgICAgICAgfSkpLFxuICAgICAgICB9O1xuICAgICAgICByZXR1cm4gdG9vbFJlc3VsdChyZXN1bHQpO1xuICAgICAgfSxcbiAgICB9LFxuXG4gICAgLy8gcGJfcHJvZHVjdF9nZXRcbiAgICB7XG4gICAgICBuYW1lOiAncGJfcHJvZHVjdF9nZXQnLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdHZXQgZGV0YWlsZWQgaW5mb3JtYXRpb24gYWJvdXQgYSBzcGVjaWZpYyBwcm9kdWN0IGJ5IElELCBpbmNsdWRpbmcgaXRzIGNvbXBvbmVudHMuJyxcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIHByb3BlcnRpZXM6IHtcbiAgICAgICAgICBpZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1Byb2R1Y3QgSUQnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgaW5jbHVkZUNvbXBvbmVudHM6IHtcbiAgICAgICAgICAgIHR5cGU6ICdib29sZWFuJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnSW5jbHVkZSB0aGUgbGlzdCBvZiBjb21wb25lbnRzIHVuZGVyIHRoaXMgcHJvZHVjdCcsXG4gICAgICAgICAgICBkZWZhdWx0OiB0cnVlLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHJlcXVpcmVkOiBbJ2lkJ10sXG4gICAgICB9LFxuICAgICAgZXhlY3V0ZTogYXN5bmMgKHBhcmFtcykgPT4ge1xuICAgICAgICBjb25zdCBwcm9kdWN0ID0gYXdhaXQgY2xpZW50LmdldFByb2R1Y3QocGFyYW1zLmlkIGFzIHN0cmluZyk7XG5cbiAgICAgICAgY29uc3QgcmVzdWx0OiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiA9IHtcbiAgICAgICAgICBpZDogcHJvZHVjdC5pZCxcbiAgICAgICAgICBuYW1lOiBwcm9kdWN0Lm5hbWUsXG4gICAgICAgICAgZGVzY3JpcHRpb246IHByb2R1Y3QuZGVzY3JpcHRpb24sXG4gICAgICAgICAgY3JlYXRlZEF0OiBwcm9kdWN0LmNyZWF0ZWRBdCxcbiAgICAgICAgICB1cGRhdGVkQXQ6IHByb2R1Y3QudXBkYXRlZEF0LFxuICAgICAgICAgIHVybDogcHJvZHVjdC5saW5rcz8uaHRtbCxcbiAgICAgICAgfTtcblxuICAgICAgICAvLyBPcHRpb25hbGx5IGluY2x1ZGUgY29tcG9uZW50c1xuICAgICAgICBpZiAocGFyYW1zLmluY2x1ZGVDb21wb25lbnRzICE9PSBmYWxzZSkge1xuICAgICAgICAgIGNvbnN0IGNvbXBvbmVudHMgPSBhd2FpdCBjbGllbnQubGlzdENvbXBvbmVudHMoe1xuICAgICAgICAgICAgcHJvZHVjdElkOiBwcm9kdWN0LmlkLFxuICAgICAgICAgICAgbGltaXQ6IDEwMCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICByZXN1bHQuY29tcG9uZW50cyA9IGNvbXBvbmVudHMubWFwKChjKSA9PiAoe1xuICAgICAgICAgICAgaWQ6IGMuaWQsXG4gICAgICAgICAgICBuYW1lOiBjLm5hbWUsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogY2xlYW5UZXh0KGMuZGVzY3JpcHRpb24sIDIwMCksXG4gICAgICAgICAgfSkpO1xuICAgICAgICAgIHJlc3VsdC5jb21wb25lbnRDb3VudCA9IGNvbXBvbmVudHMubGVuZ3RoO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHRvb2xSZXN1bHQocmVzdWx0KTtcbiAgICAgIH0sXG4gICAgfSxcblxuICAgIC8vIHBiX3Byb2R1Y3RfaGllcmFyY2h5XG4gICAge1xuICAgICAgbmFtZTogJ3BiX3Byb2R1Y3RfaGllcmFyY2h5JyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnR2V0IHRoZSBjb21wbGV0ZSBwcm9kdWN0IGhpZXJhcmNoeSBpbmNsdWRpbmcgYWxsIHByb2R1Y3RzIGFuZCB0aGVpciBjb21wb25lbnRzLiBVc2VmdWwgZm9yIHVuZGVyc3RhbmRpbmcgdGhlIHdvcmtzcGFjZSBzdHJ1Y3R1cmUuJyxcbiAgICAgIHBhcmFtZXRlcnM6IHtcbiAgICAgICAgdHlwZTogJ29iamVjdCcsXG4gICAgICAgIHByb3BlcnRpZXM6IHt9LFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jICgpID0+IHtcbiAgICAgICAgY29uc3QgaGllcmFyY2h5ID0gYXdhaXQgY2xpZW50LmdldFByb2R1Y3RIaWVyYXJjaHkoKTtcblxuICAgICAgICAvLyBCdWlsZCB0cmVlIHN0cnVjdHVyZVxuICAgICAgICBjb25zdCBwcm9kdWN0TWFwID0gbmV3IE1hcDxzdHJpbmcsIHtcbiAgICAgICAgICBpZDogc3RyaW5nO1xuICAgICAgICAgIG5hbWU6IHN0cmluZztcbiAgICAgICAgICBkZXNjcmlwdGlvbj86IHN0cmluZztcbiAgICAgICAgICBjb21wb25lbnRzOiBBcnJheTx7XG4gICAgICAgICAgICBpZDogc3RyaW5nO1xuICAgICAgICAgICAgbmFtZTogc3RyaW5nO1xuICAgICAgICAgICAgZGVzY3JpcHRpb24/OiBzdHJpbmc7XG4gICAgICAgICAgICBzdWJjb21wb25lbnRzOiBBcnJheTx7IGlkOiBzdHJpbmc7IG5hbWU6IHN0cmluZyB9PjtcbiAgICAgICAgICB9PjtcbiAgICAgICAgfT4oKTtcblxuICAgICAgICAvLyBJbml0aWFsaXplIHByb2R1Y3RzXG4gICAgICAgIGZvciAoY29uc3QgcHJvZHVjdCBvZiBoaWVyYXJjaHkucHJvZHVjdHMpIHtcbiAgICAgICAgICBwcm9kdWN0TWFwLnNldChwcm9kdWN0LmlkLCB7XG4gICAgICAgICAgICBpZDogcHJvZHVjdC5pZCxcbiAgICAgICAgICAgIG5hbWU6IHByb2R1Y3QubmFtZSxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiBjbGVhblRleHQocHJvZHVjdC5kZXNjcmlwdGlvbiwgMjAwKSxcbiAgICAgICAgICAgIGNvbXBvbmVudHM6IFtdLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQnVpbGQgY29tcG9uZW50IHRyZWUgKGNvbXBvbmVudHMgY2FuIGJlIG5lc3RlZClcbiAgICAgICAgY29uc3QgY29tcG9uZW50TWFwID0gbmV3IE1hcDxzdHJpbmcsIHR5cGVvZiBoaWVyYXJjaHkuY29tcG9uZW50c1swXSAmIHsgc3ViY29tcG9uZW50czogQXJyYXk8eyBpZDogc3RyaW5nOyBuYW1lOiBzdHJpbmcgfT4gfT4oKTtcblxuICAgICAgICBmb3IgKGNvbnN0IGNvbXBvbmVudCBvZiBoaWVyYXJjaHkuY29tcG9uZW50cykge1xuICAgICAgICAgIGNvbXBvbmVudE1hcC5zZXQoY29tcG9uZW50LmlkLCB7XG4gICAgICAgICAgICAuLi5jb21wb25lbnQsXG4gICAgICAgICAgICBzdWJjb21wb25lbnRzOiBbXSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEFzc2lnbiBjb21wb25lbnRzIHRvIHBhcmVudHNcbiAgICAgICAgZm9yIChjb25zdCBjb21wb25lbnQgb2YgaGllcmFyY2h5LmNvbXBvbmVudHMpIHtcbiAgICAgICAgICBjb25zdCBjb21wID0gY29tcG9uZW50TWFwLmdldChjb21wb25lbnQuaWQpITtcblxuICAgICAgICAgIGlmIChjb21wb25lbnQucGFyZW50Py5wcm9kdWN0Py5pZCkge1xuICAgICAgICAgICAgLy8gVG9wLWxldmVsIGNvbXBvbmVudCB1bmRlciBhIHByb2R1Y3RcbiAgICAgICAgICAgIGNvbnN0IHByb2R1Y3QgPSBwcm9kdWN0TWFwLmdldChjb21wb25lbnQucGFyZW50LnByb2R1Y3QuaWQpO1xuICAgICAgICAgICAgaWYgKHByb2R1Y3QpIHtcbiAgICAgICAgICAgICAgcHJvZHVjdC5jb21wb25lbnRzLnB1c2goe1xuICAgICAgICAgICAgICAgIGlkOiBjb21wLmlkLFxuICAgICAgICAgICAgICAgIG5hbWU6IGNvbXAubmFtZSxcbiAgICAgICAgICAgICAgICBkZXNjcmlwdGlvbjogY2xlYW5UZXh0KGNvbXAuZGVzY3JpcHRpb24sIDIwMCksXG4gICAgICAgICAgICAgICAgc3ViY29tcG9uZW50czogY29tcC5zdWJjb21wb25lbnRzLFxuICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2UgaWYgKGNvbXBvbmVudC5wYXJlbnQ/LmNvbXBvbmVudD8uaWQpIHtcbiAgICAgICAgICAgIC8vIE5lc3RlZCBjb21wb25lbnRcbiAgICAgICAgICAgIGNvbnN0IHBhcmVudCA9IGNvbXBvbmVudE1hcC5nZXQoY29tcG9uZW50LnBhcmVudC5jb21wb25lbnQuaWQpO1xuICAgICAgICAgICAgaWYgKHBhcmVudCkge1xuICAgICAgICAgICAgICBwYXJlbnQuc3ViY29tcG9uZW50cy5wdXNoKHtcbiAgICAgICAgICAgICAgICBpZDogY29tcC5pZCxcbiAgICAgICAgICAgICAgICBuYW1lOiBjb21wLm5hbWUsXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHtcbiAgICAgICAgICBwcm9kdWN0Q291bnQ6IGhpZXJhcmNoeS5wcm9kdWN0cy5sZW5ndGgsXG4gICAgICAgICAgY29tcG9uZW50Q291bnQ6IGhpZXJhcmNoeS5jb21wb25lbnRzLmxlbmd0aCxcbiAgICAgICAgICBoaWVyYXJjaHk6IEFycmF5LmZyb20ocHJvZHVjdE1hcC52YWx1ZXMoKSksXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9LFxuICBdO1xufVxuIl19