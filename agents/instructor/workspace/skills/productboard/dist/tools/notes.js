/**
 * ProductBoard Note/Feedback Management Tools
 */
import { toolResult } from '../client/types.js';
import { cleanText } from '../utils/sanitize.js';
export function createNoteTools(client) {
    return [
        // pb_note_create
        {
            name: 'pb_note_create',
            description: 'Create a customer feedback note in ProductBoard. Notes capture customer insights, feature requests, or user feedback that can be linked to features.',
            parameters: {
                type: 'object',
                properties: {
                    content: {
                        type: 'string',
                        description: 'The note content/feedback text (required, supports HTML)',
                    },
                    title: {
                        type: 'string',
                        description: 'Optional title for the note',
                    },
                    displayUrl: {
                        type: 'string',
                        description: 'URL to the original source (e.g., support ticket, Slack message)',
                    },
                    sourceOrigin: {
                        type: 'string',
                        description: 'Origin system identifier (e.g., "zendesk", "intercom", "slack")',
                    },
                    sourceRecordId: {
                        type: 'string',
                        description: 'Record ID in the origin system',
                    },
                    userEmail: {
                        type: 'string',
                        description: 'Email of the user who provided the feedback',
                    },
                    userName: {
                        type: 'string',
                        description: 'Name of the user who provided the feedback',
                    },
                    companyName: {
                        type: 'string',
                        description: 'Company/organization name of the feedback source',
                    },
                    companyId: {
                        type: 'string',
                        description: 'External company ID',
                    },
                    tags: {
                        type: 'array',
                        description: 'Array of tags to categorize the note',
                        items: { type: 'string' },
                    },
                },
                required: ['content'],
            },
            execute: async (params) => {
                const createParams = {
                    content: params.content,
                    title: params.title,
                    displayUrl: params.displayUrl,
                    tags: params.tags,
                };
                // Set source if provided
                if (params.sourceOrigin || params.sourceRecordId) {
                    createParams.source = {
                        origin: params.sourceOrigin,
                        record_id: params.sourceRecordId,
                    };
                }
                // Set user if provided
                if (params.userEmail) {
                    createParams.user = {
                        email: params.userEmail,
                        name: params.userName,
                    };
                }
                // Set company if provided
                if (params.companyName || params.companyId) {
                    createParams.company = {
                        name: params.companyName,
                        id: params.companyId,
                    };
                }
                const note = await client.createNote(createParams);
                return toolResult({
                    success: true,
                    note: {
                        id: note.id,
                        title: note.title,
                        content: cleanText(note.content, 200),
                        user: note.user?.email,
                        company: note.company?.name,
                        tags: note.tags,
                        url: note.links?.html,
                    },
                });
            },
        },
        // pb_note_list
        {
            name: 'pb_note_list',
            description: 'List customer feedback notes in ProductBoard. Can filter by date range.',
            parameters: {
                type: 'object',
                properties: {
                    limit: {
                        type: 'number',
                        description: 'Maximum number of notes to return (default: 50)',
                        default: 50,
                    },
                    createdFrom: {
                        type: 'string',
                        description: 'Filter notes created on or after this date (ISO 8601)',
                    },
                    createdTo: {
                        type: 'string',
                        description: 'Filter notes created on or before this date (ISO 8601)',
                    },
                },
            },
            execute: async (params) => {
                const listParams = {
                    limit: params.limit || 50,
                    createdFrom: params.createdFrom,
                    createdTo: params.createdTo,
                };
                const notes = await client.listNotes(listParams);
                return toolResult({
                    count: notes.length,
                    notes: notes.map((n) => ({
                        id: n.id,
                        title: n.title,
                        content: cleanText(n.content, 200),
                        user: n.user?.email,
                        company: n.company?.name,
                        tags: n.tags,
                        featureCount: n.features?.length || 0,
                        createdAt: n.createdAt,
                        url: n.links?.html,
                    })),
                });
            },
        },
        // pb_note_attach
        {
            name: 'pb_note_attach',
            description: 'Attach a note to a feature. This links customer feedback to a specific feature for insights aggregation.',
            parameters: {
                type: 'object',
                properties: {
                    noteId: {
                        type: 'string',
                        description: 'ID of the note to attach',
                    },
                    featureId: {
                        type: 'string',
                        description: 'ID of the feature to attach the note to',
                    },
                },
                required: ['noteId', 'featureId'],
            },
            execute: async (params) => {
                await client.attachNoteToFeature(params.noteId, params.featureId);
                return toolResult({
                    success: true,
                    message: `Note ${params.noteId} has been attached to feature ${params.featureId}`,
                });
            },
        },
    ];
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibm90ZXMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvdG9vbHMvbm90ZXMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUE7O0dBRUc7QUFHSCxPQUFPLEVBQXFELFVBQVUsRUFBRSxNQUFNLG9CQUFvQixDQUFDO0FBQ25HLE9BQU8sRUFBRSxTQUFTLEVBQUUsTUFBTSxzQkFBc0IsQ0FBQztBQUVqRCxNQUFNLFVBQVUsZUFBZSxDQUFDLE1BQTBCO0lBQ3hELE9BQU87UUFDTCxpQkFBaUI7UUFDakI7WUFDRSxJQUFJLEVBQUUsZ0JBQWdCO1lBQ3RCLFdBQVcsRUFDVCxzSkFBc0o7WUFDeEosVUFBVSxFQUFFO2dCQUNWLElBQUksRUFBRSxRQUFRO2dCQUNkLFVBQVUsRUFBRTtvQkFDVixPQUFPLEVBQUU7d0JBQ1AsSUFBSSxFQUFFLFFBQVE7d0JBQ2QsV0FBVyxFQUFFLDBEQUEwRDtxQkFDeEU7b0JBQ0QsS0FBSyxFQUFFO3dCQUNMLElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSw2QkFBNkI7cUJBQzNDO29CQUNELFVBQVUsRUFBRTt3QkFDVixJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUsa0VBQWtFO3FCQUNoRjtvQkFDRCxZQUFZLEVBQUU7d0JBQ1osSUFBSSxFQUFFLFFBQVE7d0JBQ2QsV0FBVyxFQUFFLGlFQUFpRTtxQkFDL0U7b0JBQ0QsY0FBYyxFQUFFO3dCQUNkLElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSxnQ0FBZ0M7cUJBQzlDO29CQUNELFNBQVMsRUFBRTt3QkFDVCxJQUFJLEVBQUUsUUFBUTt3QkFDZCxXQUFXLEVBQUUsNkNBQTZDO3FCQUMzRDtvQkFDRCxRQUFRLEVBQUU7d0JBQ1IsSUFBSSxFQUFFLFFBQVE7d0JBQ2QsV0FBVyxFQUFFLDRDQUE0QztxQkFDMUQ7b0JBQ0QsV0FBVyxFQUFFO3dCQUNYLElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSxrREFBa0Q7cUJBQ2hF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b0JBQ0QsU0FBUyxFQUFFO3dCQUNULElBQUksRUFBRSxRQUFRO3dCQUNkLFdBQVcsRUFBRSx5Q0FBeUM7cUJBQ3ZEO2lCQUNGO2dCQUNELFFBQVEsRUFBRSxDQUFDLFFBQVEsRUFBRSxXQUFXLENBQUM7YUFDbEM7WUFDRCxPQUFPLEVBQUUsS0FBSyxFQUFFLE1BQU0sRUFBRSxFQUFFO2dCQUN4QixNQUFNLE1BQU0sQ0FBQyxtQkFBbUIsQ0FDOUIsTUFBTSxDQUFDLE1BQWdCLEVBQ3ZCLE1BQU0sQ0FBQyxTQUFtQixDQUMzQixDQUFDO2dCQUNGLE9BQU8sVUFBVSxDQUFDO29CQUNoQixPQUFPLEVBQUUsSUFBSTtvQkFDYixPQUFPLEVBQUUsUUFBUSxNQUFNLENBQUMsTUFBTSxpQ0FBaUMsTUFBTSxDQUFDLFNBQVMsRUFBRTtpQkFDbEYsQ0FBQyxDQUFDO1lBQ0wsQ0FBQztTQUNGO0tBQ0YsQ0FBQztBQUNKLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIFByb2R1Y3RCb2FyZCBOb3RlL0ZlZWRiYWNrIE1hbmFnZW1lbnQgVG9vbHNcbiAqL1xuXG5pbXBvcnQgeyBQcm9kdWN0Qm9hcmRDbGllbnQgfSBmcm9tICcuLi9jbGllbnQvYXBpLWNsaWVudC5qcyc7XG5pbXBvcnQgeyBUb29sRGVmaW5pdGlvbiwgQ3JlYXRlTm90ZVBhcmFtcywgTGlzdE5vdGVzUGFyYW1zLCB0b29sUmVzdWx0IH0gZnJvbSAnLi4vY2xpZW50L3R5cGVzLmpzJztcbmltcG9ydCB7IGNsZWFuVGV4dCB9IGZyb20gJy4uL3V0aWxzL3Nhbml0aXplLmpzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZU5vdGVUb29scyhjbGllbnQ6IFByb2R1Y3RCb2FyZENsaWVudCk6IFRvb2xEZWZpbml0aW9uW10ge1xuICByZXR1cm4gW1xuICAgIC8vIHBiX25vdGVfY3JlYXRlXG4gICAge1xuICAgICAgbmFtZTogJ3BiX25vdGVfY3JlYXRlJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnQ3JlYXRlIGEgY3VzdG9tZXIgZmVlZGJhY2sgbm90ZSBpbiBQcm9kdWN0Qm9hcmQuIE5vdGVzIGNhcHR1cmUgY3VzdG9tZXIgaW5zaWdodHMsIGZlYXR1cmUgcmVxdWVzdHMsIG9yIHVzZXIgZmVlZGJhY2sgdGhhdCBjYW4gYmUgbGlua2VkIHRvIGZlYXR1cmVzLicsXG4gICAgICBwYXJhbWV0ZXJzOiB7XG4gICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICBwcm9wZXJ0aWVzOiB7XG4gICAgICAgICAgY29udGVudDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1RoZSBub3RlIGNvbnRlbnQvZmVlZGJhY2sgdGV4dCAocmVxdWlyZWQsIHN1cHBvcnRzIEhUTUwpJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHRpdGxlOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnT3B0aW9uYWwgdGl0bGUgZm9yIHRoZSBub3RlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGRpc3BsYXlVcmw6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdVUkwgdG8gdGhlIG9yaWdpbmFsIHNvdXJjZSAoZS5nLiwgc3VwcG9ydCB0aWNrZXQsIFNsYWNrIG1lc3NhZ2UpJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHNvdXJjZU9yaWdpbjoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ09yaWdpbiBzeXN0ZW0gaWRlbnRpZmllciAoZS5nLiwgXCJ6ZW5kZXNrXCIsIFwiaW50ZXJjb21cIiwgXCJzbGFja1wiKScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBzb3VyY2VSZWNvcmRJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ1JlY29yZCBJRCBpbiB0aGUgb3JpZ2luIHN5c3RlbScsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB1c2VyRW1haWw6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdFbWFpbCBvZiB0aGUgdXNlciB3aG8gcHJvdmlkZWQgdGhlIGZlZWRiYWNrJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHVzZXJOYW1lOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnTmFtZSBvZiB0aGUgdXNlciB3aG8gcHJvdmlkZWQgdGhlIGZlZWRiYWNrJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbXBhbnlOYW1lOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQ29tcGFueS9vcmdhbml6YXRpb24gbmFtZSBvZiB0aGUgZmVlZGJhY2sgc291cmNlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbXBhbnlJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0V4dGVybmFsIGNvbXBhbnkgSUQnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgdGFnczoge1xuICAgICAgICAgICAgdHlwZTogJ2FycmF5JyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnQXJyYXkgb2YgdGFncyB0byBjYXRlZ29yaXplIHRoZSBub3RlJyxcbiAgICAgICAgICAgIGl0ZW1zOiB7IHR5cGU6ICdzdHJpbmcnIH0sXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgcmVxdWlyZWQ6IFsnY29udGVudCddLFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgY29uc3QgY3JlYXRlUGFyYW1zOiBDcmVhdGVOb3RlUGFyYW1zID0ge1xuICAgICAgICAgIGNvbnRlbnQ6IHBhcmFtcy5jb250ZW50IGFzIHN0cmluZyxcbiAgICAgICAgICB0aXRsZTogcGFyYW1zLnRpdGxlIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICBkaXNwbGF5VXJsOiBwYXJhbXMuZGlzcGxheVVybCBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgdGFnczogcGFyYW1zLnRhZ3MgYXMgc3RyaW5nW10gfCB1bmRlZmluZWQsXG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gU2V0IHNvdXJjZSBpZiBwcm92aWRlZFxuICAgICAgICBpZiAocGFyYW1zLnNvdXJjZU9yaWdpbiB8fCBwYXJhbXMuc291cmNlUmVjb3JkSWQpIHtcbiAgICAgICAgICBjcmVhdGVQYXJhbXMuc291cmNlID0ge1xuICAgICAgICAgICAgb3JpZ2luOiBwYXJhbXMuc291cmNlT3JpZ2luIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICAgIHJlY29yZF9pZDogcGFyYW1zLnNvdXJjZVJlY29yZElkIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHVzZXIgaWYgcHJvdmlkZWRcbiAgICAgICAgaWYgKHBhcmFtcy51c2VyRW1haWwpIHtcbiAgICAgICAgICBjcmVhdGVQYXJhbXMudXNlciA9IHtcbiAgICAgICAgICAgIGVtYWlsOiBwYXJhbXMudXNlckVtYWlsIGFzIHN0cmluZyxcbiAgICAgICAgICAgIG5hbWU6IHBhcmFtcy51c2VyTmFtZSBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCBjb21wYW55IGlmIHByb3ZpZGVkXG4gICAgICAgIGlmIChwYXJhbXMuY29tcGFueU5hbWUgfHwgcGFyYW1zLmNvbXBhbnlJZCkge1xuICAgICAgICAgIGNyZWF0ZVBhcmFtcy5jb21wYW55ID0ge1xuICAgICAgICAgICAgbmFtZTogcGFyYW1zLmNvbXBhbnlOYW1lIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICAgIGlkOiBwYXJhbXMuY29tcGFueUlkIGFzIHN0cmluZyB8IHVuZGVmaW5lZCxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3Qgbm90ZSA9IGF3YWl0IGNsaWVudC5jcmVhdGVOb3RlKGNyZWF0ZVBhcmFtcyk7XG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHtcbiAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgIG5vdGU6IHtcbiAgICAgICAgICAgIGlkOiBub3RlLmlkLFxuICAgICAgICAgICAgdGl0bGU6IG5vdGUudGl0bGUsXG4gICAgICAgICAgICBjb250ZW50OiBjbGVhblRleHQobm90ZS5jb250ZW50LCAyMDApLFxuICAgICAgICAgICAgdXNlcjogbm90ZS51c2VyPy5lbWFpbCxcbiAgICAgICAgICAgIGNvbXBhbnk6IG5vdGUuY29tcGFueT8ubmFtZSxcbiAgICAgICAgICAgIHRhZ3M6IG5vdGUudGFncyxcbiAgICAgICAgICAgIHVybDogbm90ZS5saW5rcz8uaHRtbCxcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSxcblxuICAgIC8vIHBiX25vdGVfbGlzdFxuICAgIHtcbiAgICAgIG5hbWU6ICdwYl9ub3RlX2xpc3QnLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgICdMaXN0IGN1c3RvbWVyIGZlZWRiYWNrIG5vdGVzIGluIFByb2R1Y3RCb2FyZC4gQ2FuIGZpbHRlciBieSBkYXRlIHJhbmdlLicsXG4gICAgICBwYXJhbWV0ZXJzOiB7XG4gICAgICAgIHR5cGU6ICdvYmplY3QnLFxuICAgICAgICBwcm9wZXJ0aWVzOiB7XG4gICAgICAgICAgbGltaXQ6IHtcbiAgICAgICAgICAgIHR5cGU6ICdudW1iZXInLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdNYXhpbXVtIG51bWJlciBvZiBub3RlcyB0byByZXR1cm4gKGRlZmF1bHQ6IDUwKScsXG4gICAgICAgICAgICBkZWZhdWx0OiA1MCxcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNyZWF0ZWRGcm9tOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnRmlsdGVyIG5vdGVzIGNyZWF0ZWQgb24gb3IgYWZ0ZXIgdGhpcyBkYXRlIChJU08gODYwMSknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgY3JlYXRlZFRvOiB7XG4gICAgICAgICAgICB0eXBlOiAnc3RyaW5nJyxcbiAgICAgICAgICAgIGRlc2NyaXB0aW9uOiAnRmlsdGVyIG5vdGVzIGNyZWF0ZWQgb24gb3IgYmVmb3JlIHRoaXMgZGF0ZSAoSVNPIDg2MDEpJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIGV4ZWN1dGU6IGFzeW5jIChwYXJhbXMpID0+IHtcbiAgICAgICAgY29uc3QgbGlzdFBhcmFtczogTGlzdE5vdGVzUGFyYW1zID0ge1xuICAgICAgICAgIGxpbWl0OiBwYXJhbXMubGltaXQgYXMgbnVtYmVyIHx8IDUwLFxuICAgICAgICAgIGNyZWF0ZWRGcm9tOiBwYXJhbXMuY3JlYXRlZEZyb20gYXMgc3RyaW5nIHwgdW5kZWZpbmVkLFxuICAgICAgICAgIGNyZWF0ZWRUbzogcGFyYW1zLmNyZWF0ZWRUbyBhcyBzdHJpbmcgfCB1bmRlZmluZWQsXG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc3Qgbm90ZXMgPSBhd2FpdCBjbGllbnQubGlzdE5vdGVzKGxpc3RQYXJhbXMpO1xuICAgICAgICByZXR1cm4gdG9vbFJlc3VsdCh7XG4gICAgICAgICAgY291bnQ6IG5vdGVzLmxlbmd0aCxcbiAgICAgICAgICBub3Rlczogbm90ZXMubWFwKChuKSA9PiAoe1xuICAgICAgICAgICAgaWQ6IG4uaWQsXG4gICAgICAgICAgICB0aXRsZTogbi50aXRsZSxcbiAgICAgICAgICAgIGNvbnRlbnQ6IGNsZWFuVGV4dChuLmNvbnRlbnQsIDIwMCksXG4gICAgICAgICAgICB1c2VyOiBuLnVzZXI/LmVtYWlsLFxuICAgICAgICAgICAgY29tcGFueTogbi5jb21wYW55Py5uYW1lLFxuICAgICAgICAgICAgdGFnczogbi50YWdzLFxuICAgICAgICAgICAgZmVhdHVyZUNvdW50OiBuLmZlYXR1cmVzPy5sZW5ndGggfHwgMCxcbiAgICAgICAgICAgIGNyZWF0ZWRBdDogbi5jcmVhdGVkQXQsXG4gICAgICAgICAgICB1cmw6IG4ubGlua3M/Lmh0bWwsXG4gICAgICAgICAgfSkpLFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSxcblxuICAgIC8vIHBiX25vdGVfYXR0YWNoXG4gICAge1xuICAgICAgbmFtZTogJ3BiX25vdGVfYXR0YWNoJyxcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICAnQXR0YWNoIGEgbm90ZSB0byBhIGZlYXR1cmUuIFRoaXMgbGlua3MgY3VzdG9tZXIgZmVlZGJhY2sgdG8gYSBzcGVjaWZpYyBmZWF0dXJlIGZvciBpbnNpZ2h0cyBhZ2dyZWdhdGlvbi4nLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICB0eXBlOiAnb2JqZWN0JyxcbiAgICAgICAgcHJvcGVydGllczoge1xuICAgICAgICAgIG5vdGVJZDoge1xuICAgICAgICAgICAgdHlwZTogJ3N0cmluZycsXG4gICAgICAgICAgICBkZXNjcmlwdGlvbjogJ0lEIG9mIHRoZSBub3RlIHRvIGF0dGFjaCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICBmZWF0dXJlSWQ6IHtcbiAgICAgICAgICAgIHR5cGU6ICdzdHJpbmcnLFxuICAgICAgICAgICAgZGVzY3JpcHRpb246ICdJRCBvZiB0aGUgZmVhdHVyZSB0byBhdHRhY2ggdGhlIG5vdGUgdG8nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHJlcXVpcmVkOiBbJ25vdGVJZCcsICdmZWF0dXJlSWQnXSxcbiAgICAgIH0sXG4gICAgICBleGVjdXRlOiBhc3luYyAocGFyYW1zKSA9PiB7XG4gICAgICAgIGF3YWl0IGNsaWVudC5hdHRhY2hOb3RlVG9GZWF0dXJlKFxuICAgICAgICAgIHBhcmFtcy5ub3RlSWQgYXMgc3RyaW5nLFxuICAgICAgICAgIHBhcmFtcy5mZWF0dXJlSWQgYXMgc3RyaW5nXG4gICAgICAgICk7XG4gICAgICAgIHJldHVybiB0b29sUmVzdWx0KHtcbiAgICAgICAgICBzdWNjZXNzOiB0cnVlLFxuICAgICAgICAgIG1lc3NhZ2U6IGBOb3RlICR7cGFyYW1zLm5vdGVJZH0gaGFzIGJlZW4gYXR0YWNoZWQgdG8gZmVhdHVyZSAke3BhcmFtcy5mZWF0dXJlSWR9YCxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0sXG4gIF07XG59XG4iXX0=