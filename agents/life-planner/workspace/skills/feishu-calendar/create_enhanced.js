const { program } = require('commander');
const Lark = require('@larksuiteoapi/node-sdk');
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;

if (!APP_ID || !APP_SECRET) {
    console.error('Error: FEISHU_APP_ID or FEISHU_APP_SECRET not set.');
    process.exit(1);
}

const client = new Lark.Client({
    appId: APP_ID,
    appSecret: APP_SECRET,
});

// 分类配置
const CATEGORIES = {
    'work': { prefix: '【工作】', label: '工作', color: '#FF6B6B' },
    'study': { prefix: '【学习】', label: '学习', color: '#4ECDC4' },
    'life': { prefix: '【生活】', label: '生活', color: '#45B7D1' },
    'health': { prefix: '【健康】', label: '健康', color: '#96CEB4' }
};

// 提醒配置
const REMINDER_OPTIONS = {
    '5m': { minutes: 5 },
    '15m': { minutes: 15 },
    '30m': { minutes: 30 },
    '1h': { minutes: 60 },
    '2h': { minutes: 120 },
    '1d': { minutes: 1440 },
    '1w': { minutes: 10080 }
};

program
    .requiredOption('--summary <text>', 'Event title')
    .requiredOption('--start <time>', 'Start time (YYYY-MM-DD HH:mm)')
    .requiredOption('--end <time>', 'End time (YYYY-MM-DD HH:mm)')
    .option('--desc <text>', 'Description')
    .option('--calendar <id>', 'Target Calendar ID')
    .option('--attendees <ids>', 'Comma-separated user OpenIDs to invite')
    .option('--category <type>', 'Category: work, study, life, health', 'life')
    .option('--reminder <time>', 'Reminder: 5m, 15m, 30m, 1h, 2h, 1d, 1w', '15m')
    .option('--priority', 'Mark as high priority (important)', false)
    .parse(process.argv);

const options = program.opts();

async function createEvent() {
    try {
        const startTs = Math.floor(new Date(options.start).getTime() / 1000);
        const endTs = Math.floor(new Date(options.end).getTime() / 1000);

        if (isNaN(startTs) || isNaN(endTs)) {
            console.error('Invalid date format.');
            process.exit(1);
        }

        // 处理分类
        const category = CATEGORIES[options.category] || CATEGORIES.life;
        let summary = options.summary;
        if (!summary.includes(category.prefix)) {
            summary = `${category.prefix}${summary}`;
        }

        // 处理提醒
        const reminder = REMINDER_OPTIONS[options.reminder] || REMINDER_OPTIONS['15m'];
        
        // 处理优先级标记
        if (options.priority) {
            summary = `⭐ ${summary}`;
        }

        // Auto-discover calendar if not provided
        let targetCalendarId = options.calendar;
        if (!targetCalendarId) {
             try {
                 const calList = await client.calendar.calendar.list();
                 if (calList.code === 0 && calList.data.calendar_list && calList.data.calendar_list.length > 0) {
                     const botCal = calList.data.calendar_list.find(c => c.summary === 'OpenClaw Assistant') || calList.data.calendar_list[0];
                     targetCalendarId = botCal.calendar_id;
                     console.log(`Auto-selected calendar: ${botCal.summary} (${targetCalendarId})`);
                 }
             } catch (e) {
                 console.warn("Failed to auto-discover calendar:", e.message);
             }
        }

        if (!targetCalendarId) {
            console.error("No calendar found. Please create one first.");
            process.exit(1);
        }

        const attendees = [];
        if (options.attendees) {
            options.attendees.split(',').forEach(id => {
                attendees.push({
                    type: 'user',
                    user_id: id.trim()
                });
            });
        }

        console.log(`Creating event on calendar: ${targetCalendarId}`);

        // 构建请求数据
        const eventData = {
            summary: summary,
            description: options.desc || `📅 分类: ${category.label}\n⏰ 提醒: ${options.reminder}前`,
            need_notification: true,
            start_time: { timestamp: String(startTs), timezone: 'Asia/Shanghai' },
            end_time: { timestamp: String(endTs), timezone: 'Asia/Shanghai' },
            attendees: attendees.length > 0 ? attendees : undefined,
            vchat: { vc_type: 'no_meeting' },
            reminders: {
                want_notification: true,
                reminders: [
                    {
                        minutes: reminder.minutes,
                        type: 'popup'
                    }
                ]
            }
        };

        async function tryCreate(calId) {
            return await client.request({
                method: 'POST',
                url: `/open-apis/calendar/v4/calendars/${encodeURIComponent(calId)}/events?user_id_type=open_id`,
                data: eventData
            });
        }

        let response = await tryCreate(targetCalendarId);

        // Fallback to primary if specific ID fails
        if (response.code !== 0 && targetCalendarId !== 'primary') {
             console.log(`Creation failed on ${targetCalendarId} (${response.code}). Retrying on 'primary'...`);
             response = await tryCreate('primary');
        }

        if (response.code !== 0) {
            console.error(`Feishu API Error: ${response.msg} (Code: ${response.code})`);
            process.exit(1);
        }

        const evt = response.data.event;
        console.log(`✅ Event Created Successfully!`);
        console.log(`   📝 Title: ${evt.summary}`);
        console.log(`   🏷️  Category: ${category.label}`);
        console.log(`   ⏰ Time: ${new Date(parseInt(evt.start_time.timestamp)*1000).toLocaleString()}`);
        console.log(`   🔔 Reminder: ${options.reminder} before`);
        console.log(`   🔗 Link: ${evt.app_link}`);

        // 记录到追踪日志
        const logEntry = {
            timestamp: new Date().toISOString(),
            summary: evt.summary,
            category: category.label,
            start_time: options.start,
            end_time: options.end,
            reminder: options.reminder,
            priority: options.priority || false,
            status: 'created'
        };
        
        const logPath = require('path').resolve(__dirname, '../../calendar_tracking.json');
        const fs = require('fs');
        let tracking = [];
        try {
            if (fs.existsSync(logPath)) {
                tracking = JSON.parse(fs.readFileSync(logPath, 'utf-8'));
            }
        } catch (e) {
            tracking = [];
        }
        tracking.push(logEntry);
        fs.writeFileSync(logPath, JSON.stringify(tracking, null, 2));
        
        console.log(`   📊 Tracked in calendar_tracking.json`);

    } catch (e) {
        console.error('Error:', e.message);
        if (e.response) console.error('Data:', JSON.stringify(e.response.data));
    }
}

createEvent();
