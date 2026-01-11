
import { Injectable } from '@angular/core';
import { Observable, Subject, BehaviorSubject } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface WebSocketMessage {
    type: string;
    event?: string;
    collection?: string;
    data?: any;
    [key: string]: any;
}

@Injectable({
    providedIn: 'root'
})
export class WebsocketService {
    private socket: WebSocket | null = null;
    private messagesSubject = new Subject<WebSocketMessage>();
    private isConnectedSubject = new BehaviorSubject<boolean>(false);
    public isConnected$ = this.isConnectedSubject.asObservable();

    private reconnectInterval = 5000;
    private maxReconnectAttempts = 5;
    private reconnectAttempts = 0;

    constructor() { }

    public connect(token: string): void {
        if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
            return;
        }

        // Determine WS URL from HTTP URL (replace http -> ws)
        const wsUrl = environment.directusUrl.replace(/^http/, 'ws') + '/websocket';

        console.log(`Connecting to WebSocket: ${wsUrl}`);
        this.socket = new WebSocket(wsUrl);

        this.socket.onopen = () => {
            console.log('WebSocket Connected');
            this.reconnectAttempts = 0;

            // Handshake Authentication
            this.sendMessage({
                type: 'auth',
                access_token: token
            });
        };

        this.socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);

                // Handle Auth Response
                if (message.type === 'auth' && message.status === 'ok') {
                    console.log('WebSocket Authenticated');
                    this.isConnectedSubject.next(true);
                }

                // Handle Ping/Pong (if needed, Directus usually handles this)
                if (message.type === 'ping') {
                    this.sendMessage({ type: 'pong' });
                    return;
                }

                this.messagesSubject.next(message);
            } catch (e) {
                console.error('Error parsing WebSocket message', e);
            }
        };

        this.socket.onclose = (event) => {
            console.log('WebSocket Closed', event);
            this.isConnectedSubject.next(false);
            this.socket = null;
            this.attemptReconnect(token);
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket Error', error);
        };
    }

    private attemptReconnect(token: string): void {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`Attempting reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
            setTimeout(() => this.connect(token), this.reconnectInterval);
        }
    }

    public sendMessage(message: any): void {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(message));
        } else {
            console.warn('Cannot send message, WebSocket not connected');
        }
    }

    public subscribe(collection: string, uid: string = `sub-${collection}`): void {
        if (!this.isConnectedSubject.value) return;

        this.sendMessage({
            type: 'subscribe',
            collection: collection,
            uid: uid
        });
    }

    public subscribeToEvent(event: string, uid: string = `event-${event}`): void {
        if (!this.isConnectedSubject.value) return;

        this.sendMessage({
            type: 'subscribe',
            event: event,
            uid: uid
        });
    }

    public unsubscribe(uid: string): void {
        this.sendMessage({
            type: 'unsubscribe',
            uid: uid
        });
    }

    public onMessage(type: string): Observable<WebSocketMessage> {
        return this.messagesSubject.pipe(
            filter(msg => msg.type === type)
        );
    }

    public onEvent(eventName: string): Observable<any> {
        return this.messagesSubject.pipe(
            filter(msg => msg.type === 'like_event' || (msg.type === 'subscription' && msg.event === eventName)),
            // Custom filtering for our like-manager extension which sends 'like_event' type
            filter(msg => {
                if (eventName === 'like_notification') {
                    return msg.type === 'like_event';
                }
                return true;
            })
        );
    }
}
