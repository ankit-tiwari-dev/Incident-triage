import dotenv from 'dotenv';
import connectDB from './index.js';
import { IncidentModel, normalizeString } from '../models/Incident.js';
import type { Severity, Status } from '../types/incident.js';

dotenv.config({ path: './.env' });

interface SeedIncident {
  title: string;
  service: string;
  severity: Severity;
  status: Status;
  version?: number;
  minutesAgo: number;
}

const dummyIncidents: SeedIncident[] = [
  {
    title: 'Payment Gateway Latency Spike',
    service: 'payment-service',
    severity: 'P0',
    status: 'open',
    version: 1,
    minutesAgo: 10,
  },
  {
    title: 'Stripe Webhook Delivery Failures',
    service: 'payment-service',
    severity: 'P1',
    status: 'investigating',
    version: 2,
    minutesAgo: 25,
  },
  {
    title: 'Database Connection Pool Exhaustion',
    service: 'database-cluster',
    severity: 'P0',
    status: 'investigating',
    version: 3,
    minutesAgo: 45,
  },
  {
    title: 'Redis Cache Memory Threshold Breach',
    service: 'cache-service',
    severity: 'P2',
    status: 'open',
    version: 1,
    minutesAgo: 60,
  },
  {
    title: 'Auth Service JWT Verification Timeout',
    service: 'auth-service',
    severity: 'P0',
    status: 'open',
    version: 1,
    minutesAgo: 75,
  },
  {
    title: 'OAuth2 Refresh Token Expiry Bug',
    service: 'auth-service',
    severity: 'P2',
    status: 'resolved',
    version: 2,
    minutesAgo: 120,
  },
  {
    title: 'Order Processing Queue Backlog',
    service: 'order-service',
    severity: 'P1',
    status: 'open',
    version: 1,
    minutesAgo: 140,
  },
  {
    title: 'Inventory Sync Mismatch',
    service: 'inventory-service',
    severity: 'P2',
    status: 'investigating',
    version: 2,
    minutesAgo: 180,
  },
  {
    title: 'Kafka Consumer Lag Spike',
    service: 'event-bus',
    severity: 'P1',
    status: 'open',
    version: 1,
    minutesAgo: 210,
  },
  {
    title: 'Elasticsearch Cluster Red Status',
    service: 'search-api',
    severity: 'P0',
    status: 'investigating',
    version: 4,
    minutesAgo: 240,
  },
  {
    title: 'User Profile Image Upload Failures',
    service: 'user-service',
    severity: 'P3',
    status: 'resolved',
    version: 2,
    minutesAgo: 300,
  },
  {
    title: 'Notification SMS Gateway Timeout',
    service: 'notification-service',
    severity: 'P2',
    status: 'open',
    version: 1,
    minutesAgo: 330,
  },
  {
    title: 'Billing Invoice Generation Failure',
    service: 'billing-service',
    severity: 'P1',
    status: 'investigating',
    version: 2,
    minutesAgo: 360,
  },
  {
    title: 'Kubernetes Node Out of Memory (OOM)',
    service: 'k8s-ingress',
    severity: 'P0',
    status: 'open',
    version: 1,
    minutesAgo: 400,
  },
  {
    title: 'CDN Edge Server SSL Certificate Expiry',
    service: 'cdn-service',
    severity: 'P0',
    status: 'resolved',
    version: 3,
    minutesAgo: 450,
  },
  {
    title: 'Cart Abandonment Tracking Discrepancy',
    service: 'analytics-service',
    severity: 'P3',
    status: 'open',
    version: 1,
    minutesAgo: 500,
  },
  {
    title: 'GraphQL Gateway Schema Stitching Failure',
    service: 'api-gateway',
    severity: 'P1',
    status: 'investigating',
    version: 2,
    minutesAgo: 550,
  },
  {
    title: 'Third-party ERP Webhook Failure',
    service: 'erp-integration',
    severity: 'P3',
    status: 'resolved',
    version: 2,
    minutesAgo: 600,
  },
  {
    title: 'Fraud Detection Engine High Latency',
    service: 'risk-engine',
    severity: 'P1',
    status: 'open',
    version: 1,
    minutesAgo: 650,
  },
  {
    title: 'Search Auto-complete Index Corrupted',
    service: 'search-api',
    severity: 'P2',
    status: 'resolved',
    version: 3,
    minutesAgo: 700,
  },
  {
    title: 'Log Aggregation Storage Full',
    service: 'logging-pipeline',
    severity: 'P2',
    status: 'investigating',
    version: 2,
    minutesAgo: 750,
  },
  {
    title: 'Email Delivery Rate Limit Exceeded',
    service: 'notification-service',
    severity: 'P3',
    status: 'open',
    version: 1,
    minutesAgo: 800,
  },
  {
    title: 'Database Read Replica Replication Lag',
    service: 'database-cluster',
    severity: 'P1',
    status: 'investigating',
    version: 2,
    minutesAgo: 850,
  },
  {
    title: 'Prometheus Metrics Collector Memory Leak',
    service: 'monitoring-stack',
    severity: 'P3',
    status: 'resolved',
    version: 2,
    minutesAgo: 900,
  },
  {
    title: 'Customer Refund API Failure',
    service: 'payment-service',
    severity: 'P0',
    status: 'investigating',
    version: 3,
    minutesAgo: 950,
  },
  {
    title: 'Shipping Carrier Rate API Down',
    service: 'logistics-service',
    severity: 'P1',
    status: 'open',
    version: 1,
    minutesAgo: 1000,
  },
  {
    title: 'Session Store Eviction Spike',
    service: 'auth-service',
    severity: 'P2',
    status: 'resolved',
    version: 2,
    minutesAgo: 1050,
  },
  {
    title: 'Recommendation Engine Cold Start Delay',
    service: 'ml-recommendations',
    severity: 'P3',
    status: 'open',
    version: 1,
    minutesAgo: 1100,
  },
  {
    title: 'SSL Handshake Failure on Ingress',
    service: 'k8s-ingress',
    severity: 'P0',
    status: 'resolved',
    version: 4,
    minutesAgo: 1150,
  },
  {
    title: 'PDF Export Service Out of Memory',
    service: 'reporting-service',
    severity: 'P2',
    status: 'open',
    version: 1,
    minutesAgo: 1200,
  },
  {
    title: 'Webhook Retry Mechanism Deadlock',
    service: 'webhook-worker',
    severity: 'P2',
    status: 'investigating',
    version: 2,
    minutesAgo: 1250,
  },
  {
    title: 'Catalog Metadata Desynchronization',
    service: 'catalog-service',
    severity: 'P3',
    status: 'resolved',
    version: 2,
    minutesAgo: 1300,
  },
];

async function seedDatabase() {
  try {
    await connectDB();

    console.log('Clearing existing incidents...');
    await IncidentModel.deleteMany({});

    console.log('Inserting 32 dummy incidents...');
    const now = Date.now();

    const formattedIncidents = dummyIncidents.map((inc) => {
      const createdAt = new Date(now - inc.minutesAgo * 60 * 1000);
      return {
        title: inc.title.trim(),
        normalizedTitle: normalizeString(inc.title),
        service: inc.service.trim(),
        normalizedService: normalizeString(inc.service),
        severity: inc.severity,
        status: inc.status,
        version: inc.version || 1,
        createdAt,
        updatedAt: createdAt,
      };
    });

    await IncidentModel.insertMany(formattedIncidents);

    console.log('✅ Successfully seeded 32 incidents into database!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();
