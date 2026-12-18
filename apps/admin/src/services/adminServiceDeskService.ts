import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  SERVICE_REQUEST_STATUSES,
  type ServiceIssueType,
  type ServiceRequest,
  type ServiceRequestStatus,
} from '@aquapure/shared';
import { db } from './firebase';
import { toIsoTimestamp } from '../utils/formatters';

function mapServiceRequestDoc(
  id: string,
  data: Record<string, unknown>
): ServiceRequest {
  return {
    id,
    userId: typeof data.userId === 'string' ? data.userId : '',
    customerName: typeof data.customerName === 'string' ? data.customerName : 'Customer',
    customerEmail: typeof data.customerEmail === 'string' ? data.customerEmail : '',
    customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : '',
    productName: typeof data.productName === 'string' ? data.productName : 'AquaPure Unit',
    issueType: (typeof data.issueType === 'string'
      ? data.issueType
      : 'other') as ServiceIssueType,
    description: typeof data.description === 'string' ? data.description : '',
    status: (typeof data.status === 'string'
      ? data.status
      : 'pending') as ServiceRequestStatus,
    adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : '',
    createdAt: toIsoTimestamp(data.createdAt),
    updatedAt: toIsoTimestamp(data.updatedAt),
  };
}

/**
 * Subscribes to all customer service requests ordered by newest first.
 */
export function subscribeToServiceRequests(
  onData: (requests: ServiceRequest[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const requestsQuery = query(
    collection(db, 'serviceRequests'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    requestsQuery,
    (snapshot) => {
      const requests = snapshot.docs.map((docSnap) =>
        mapServiceRequestDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData(requests);
    },
    (error) => {
      onError(
        error instanceof Error ? error : new Error('Failed to load service requests.')
      );
    }
  );
}

/**
 * Updates a service request's status and optional admin notes.
 */
export async function updateServiceRequestStatus(
  requestId: string,
  status: ServiceRequestStatus,
  adminNotes?: string
): Promise<void> {
  if (!requestId) {
    throw new Error('Service request ID is required.');
  }
  if (!SERVICE_REQUEST_STATUSES.includes(status)) {
    throw new Error(`Unsupported service request status: ${status}`);
  }

  const requestRef = doc(db, 'serviceRequests', requestId);
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };

  if (typeof adminNotes === 'string') {
    payload.adminNotes = adminNotes.trim();
  }

  await updateDoc(requestRef, payload);
}
