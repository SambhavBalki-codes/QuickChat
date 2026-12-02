import React, { useContext, useEffect, useRef, useState } from 'react'
import assets from '../assets/assets'
import { formatMessageTime } from '../lib/utils'
import { ChatContext } from '../../context/ChatContext'
import { AuthContext } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const ChatContainer = () => {
    
    const { messages, selectedUser, setSelectedUser, sendMessage, getMessages, typingUsers } = useContext(ChatContext)

    const { authUser, onlineUsers, socket } = useContext(AuthContext)

    const scrollEnd = useRef()
    const typingTimeout = useRef(null)

    const [input, setInput] = useState('');
    const isSelectedUserTyping = selectedUser && typingUsers[selectedUser._id]

    const handleInputChange = (e) => {
        setInput(e.target.value)

        if (!socket || !selectedUser || !authUser) return

        socket.emit('typing', { receiverId: selectedUser._id })

        clearTimeout(typingTimeout.current)
        const receiverId = selectedUser._id
        typingTimeout.current = setTimeout(() => {
            socket.emit('stop typing', { receiverId })
            typingTimeout.current = null
        }, 1500)
    }

    const stopTyping = () => {
        clearTimeout(typingTimeout.current)
        typingTimeout.current = null
        if (socket && selectedUser) {
            socket.emit('stop typing', { receiverId: selectedUser._id })
        }
    }

    const handleSendMessage = async (e)=>{
        e.preventDefault();
        if(input.trim() === "") return null;
        await sendMessage({text: input.trim()}) //removes white space 
        setInput("")
        stopTyping()
    }

    // Handle sending an image
    const handleSendImage = async (e)=>{
        const file = e.target.files[0];
        if(!file || !file.type.startsWith("image/")){
            toast.error("select an image file")
            return;
        }
        const reader = new FileReader();

        reader.onloadend = async ()=>{
            await sendMessage({image: reader.result})
            e.target.value = ""
        }
        reader.readAsDataURL(file)
    }

    useEffect(()=>{
        if(selectedUser){
            getMessages(selectedUser._id)
        }
    },[selectedUser])

    useEffect(()=>{
        if(scrollEnd.current && messages){
            scrollEnd.current.scrollIntoView({behavior: 'smooth'})
        }
    },[messages, isSelectedUserTyping])

    return selectedUser ? (
        <div className='relative flex h-full min-h-0 flex-col overflow-hidden bg-slate-950/20 text-white backdrop-blur-lg'>

            {/* ----- header ------ */}
            <div className='flex shrink-0 items-center gap-3 border-b border-white/10 bg-slate-950/10 px-4 py-3 sm:px-5'>
                <img src={selectedUser.profilePic || assets.avatar_icon} alt="" className='h-10 w-10 rounded-full object-cover ring-2 ring-white/10' />
                <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-semibold text-white sm:text-base'>{selectedUser.fullName}</p>
                    <p className='mt-0.5 flex items-center gap-1.5 text-xs text-slate-400'>
                        <span className={`h-1.5 w-1.5 rounded-full ${onlineUsers.includes(selectedUser._id) ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
                        {onlineUsers.includes(selectedUser._id) ? 'Online' : 'Offline'}
                    </p>
                </div>
                <button type='button' onClick={()=> setSelectedUser(null)} aria-label='Back to conversations' className='rounded-full p-2 transition hover:bg-white/10 md:hidden'>
                    <img src={assets.arrow_icon} alt="" className='h-5 w-5' />
                </button>
                <img src={assets.help_icon} alt="" className='hidden h-5 w-5 opacity-70 md:block' />
            </div>


            {/* --------- chat Area ------------- */}
            <div className='flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-4 py-5 sm:px-6'>
                {messages.map((msg, index)=>(
                    <div key={index} className={`flex max-w-[88%] items-end gap-2 sm:max-w-[75%] ${msg.senderId === authUser._id ? 'ml-auto' : 'mr-auto flex-row-reverse'}`}>
                        {msg.image ? (
                            <img src={msg.image} alt="Shared image" className='mb-1 max-h-72 max-w-full rounded-2xl border border-white/10 object-cover shadow-lg sm:max-w-[280px]' />
                        ) : (
                            <p className={`max-w-full whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${msg.senderId === authUser._id ? 'rounded-br-sm bg-violet-600 text-white' : 'rounded-bl-sm border border-white/10 bg-slate-800/90 text-slate-100'}`}>{msg.text}</p>
                        )}

                        <div className='mb-1 flex shrink-0 flex-col items-center gap-1'>
                            <img src={msg.senderId === authUser._id ? authUser?.profilePic || assets.avatar_icon : selectedUser?.profilePic || assets.avatar_icon
                            } alt="" className='h-7 w-7 rounded-full object-cover ring-1 ring-white/10' />
                            <p className='whitespace-nowrap text-[10px] text-slate-500'>{formatMessageTime(msg.createdAt)}</p>
                        </div>
                    </div>
                ))}
                {isSelectedUserTyping && (
                    <div role='status' aria-live='polite' className='mr-auto flex items-center gap-2'>
                        <img src={selectedUser.profilePic || assets.avatar_icon} alt="" className='h-7 w-7 rounded-full object-cover ring-1 ring-white/10' />
                        <div className='flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-slate-800/90 px-3.5 py-2.5'>
                            <span aria-hidden='true' className='h-1.5 w-1.5 animate-bounce rounded-full bg-violet-300'></span>
                            <span className='text-xs text-slate-300'>is typing</span>
                        </div>
                    </div>
                )}
                <div ref={scrollEnd}></div>
            </div>

            {/* --------- bottom Area ------------- */}
            <form onSubmit={handleSendMessage} className='flex shrink-0 items-center gap-2 border-t border-white/10 bg-slate-950/20 p-3 sm:gap-3 sm:px-5 sm:py-4'>
                <div className='flex min-w-0 flex-1 items-center rounded-2xl border border-white/10 bg-white/5 px-3 transition focus-within:border-violet-400/60 focus-within:bg-white/[0.07]'>
                    <input onChange={handleInputChange} value={input} type="text" placeholder='Type a message...' aria-label='Message' className='min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500' />
                    <input onChange={handleSendImage} type="file" id='image' accept='image/png, image/jpeg' hidden />
                    <label htmlFor="image" className='cursor-pointer rounded-lg p-2 transition hover:bg-white/10' aria-label='Attach an image'>
                        <img src={assets.gallery_icon} alt="" className='h-5 w-5 opacity-70' />
                    </label>
                </div>
                <button type='submit' aria-label='Send message' className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 shadow-lg shadow-violet-950/30 transition hover:bg-violet-500 active:scale-95'>
                    <img src={assets.send_button} alt="" className='h-5 w-5 object-contain' />
                </button>
            </form>
        </div>
    ) : (
        <div className='hidden h-full flex-col items-center justify-center gap-3 bg-slate-950/10 text-slate-400 md:flex'>
            <div className='flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-white/5'>
                <img src={assets.logo_icon} alt="" className='max-h-12 max-w-12 opacity-80' />
            </div>
            <p className='text-lg font-medium text-white'>Chat anytime, anywhere</p>
            <p className='text-sm'>Choose a conversation to get started</p>
        </div>
    )
}

export default ChatContainer