#!/usr/bin/env node

/**
 * 日程追踪系统
 * 用于记录和追踪日程完成情况
 */

const fs = require('fs');
const path = require('path');

const TRACKING_FILE = path.resolve(__dirname, '../../calendar_tracking.json');

// 初始化追踪文件
function initTracking() {
    if (!fs.existsSync(TRACKING_FILE)) {
        fs.writeFileSync(TRACKING_FILE, JSON.stringify({
            created: new Date().toISOString(),
            events: [],
            stats: {
                total: 0,
                completed: 0,
                missed: 0,
                pending: 0,
                byCategory: {
                    work: { total: 0, completed: 0 },
                    study: { total: 0, completed: 0 },
                    life: { total: 0, completed: 0 },
                    health: { total: 0, completed: 0 }
                }
            }
        }, null, 2));
    }
    return JSON.parse(fs.readFileSync(TRACKING_FILE, 'utf-8'));
}

// 保存追踪数据
function saveTracking(data) {
    fs.writeFileSync(TRACKING_FILE, JSON.stringify(data, null, 2));
}

// 获取今日统计
function getTodayStats() {
    const data = initTracking();
    const today = new Date().toISOString().split('T')[0];
    
    const todayEvents = data.events.filter(e => e.start_date === today);
    
    const stats = {
        total: todayEvents.length,
        completed: todayEvents.filter(e => e.status === 'completed').length,
        pending: todayEvents.filter(e => e.status === 'pending').length,
        missed: todayEvents.filter(e => e.status === 'missed').length
    };
    
    stats.completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    
    return stats;
}

// 获取本周统计
function getWeekStats() {
    const data = initTracking();
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const weekStartStr = weekStart.toISOString().split('T')[0];
    
    const weekEvents = data.events.filter(e => e.start_date >= weekStartStr);
    
    const stats = {
        total: weekEvents.length,
        completed: weekEvents.filter(e => e.status === 'completed').length,
        pending: weekEvents.filter(e => e.status === 'pending').length,
        missed: weekEvents.filter(e => e.status === 'missed').length,
        byCategory: {}
    };
    
    // 按分类统计
    ['work', 'study', 'life', 'health'].forEach(cat => {
        const catEvents = weekEvents.filter(e => e.category === cat);
        stats.byCategory[cat] = {
            total: catEvents.length,
            completed: catEvents.filter(e => e.status === 'completed').length,
            rate: catEvents.length > 0 ? Math.round((catEvents.filter(e => e.status === 'completed').length / catEvents.length) * 100) : 0
        };
    });
    
    stats.completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    
    return stats;
}

// 标记完成
function markComplete(eventId) {
    const data = initTracking();
    const event = data.events.find(e => e.id === eventId);
    if (event) {
        event.status = 'completed';
        event.completed_at = new Date().toISOString();
        saveTracking(data);
        return true;
    }
    return false;
}

// 显示统计报告
function showReport() {
    console.log('\n📊 日程追踪报告\n' + '='.repeat(30));
    
    const today = getTodayStats();
    console.log(`\n🗓️  今日 (${new Date().toISOString().split('T')[0]})`);
    console.log(`   总日程: ${today.total}`);
    console.log(`   ✅ 已完成: ${today.completed}`);
    console.log(`   ⏳ 待完成: ${today.pending}`);
    console.log(`   ❌ 已错过: ${today.missed}`);
    console.log(`   📈 完成率: ${today.completionRate}%`);
    
    const week = getWeekStats();
    console.log(`\n📅 本周 (${new Date().toISOString().split('T')[0]})`);
    console.log(`   总日程: ${week.total}`);
    console.log(`   ✅ 已完成: ${week.completed}`);
    console.log(`   ⏳ 待完成: ${week.pending}`);
    console.log(`   ❌ 已错过: ${week.missed}`);
    console.log(`   📈 完成率: ${week.completionRate}%`);
    
    console.log(`\n🏷️  分类统计:`);
    Object.entries(week.byCategory).forEach(([cat, stats]) => {
        const catNames = { work: '工作', study: '学习', life: '生活', health: '健康' };
        console.log(`   ${catNames[cat]}: ${stats.completed}/${stats.total} (${stats.rate}%)`);
    });
    
    console.log('\n' + '='.repeat(30));
}

// 导出模块
module.exports = {
    initTracking,
    getTodayStats,
    getWeekStats,
    markComplete,
    showReport
};

// CLI 入口
if (require.main === module) {
    const args = process.argv.slice(2);
    const command = args[0];
    
    if (command === 'report') {
        showReport();
    } else if (command === 'today') {
        const stats = getTodayStats();
        console.log(JSON.stringify(stats, null, 2));
    } else if (command === 'week') {
        const stats = getWeekStats();
        console.log(JSON.stringify(stats, null, 2));
    } else {
        console.log(`
📅 日程追踪系统

用法:
  node track.js report    - 显示完整报告
  node track.js today    - 今日统计
  node track.js week     - 本周统计
`);
    }
}
